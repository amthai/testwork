import OpenAI from "openai"
import { z, ZodError } from "zod"
import { zodTextFormat } from "openai/helpers/zod"
import type { ResponseInputContent } from "openai/resources/responses/responses"
import WebSocket from "ws"
import { generatedFeedbackSchema, type DefenseSession, type Feedback } from "../src/lib/session.js"
import type { Config } from "./config.js"
import { AppError, providerError } from "./errors.js"
import type { Frame } from "./store.js"
import { coverageSchema, imageSourceSchema, generatedBriefAnalysisSchema, reportDetailsSchema, rewriteSchema, type BriefAnalysis, type BriefImage } from "../src/lib/methodology.js"
import { briefInstructions, imageReadingInstructions } from "../src/lib/roles/design-lead.js"
import { validateBrief, validateFeedback } from "./methodology/validation.js"

import { reportSources } from "./methodology/report-sources.js"
import type { InterviewerId } from "../src/lib/interviewers.js"
import { interviewerProfiles, teamFeedbackInstructions, teamMentorInstructions } from "../src/lib/roles/team.js"
import { ExpertSpeech } from "./expert-speech.js"
import type { LocalVoiceCall } from "./local-voice.js"

export type ControlConnection = {
  expertSpeech?: ExpertSpeech
  speakExpert?: (token: string, speaker: InterviewerId, spoken: string) => void
  voice?: LocalVoiceCall
  callId: string
  sdp: string
  send: (event: object) => void
  close: () => void
}
export interface Provider {
  connect(sdp: string, owner: string, history: string, onEvent: (event: unknown) => void, onClose: () => void, onCreated: (id: string) => void): Promise<ControlConnection>
  readBriefImages(images: BriefImage[]): Promise<BriefAnalysis["imageSources"]>
  analyzeBrief(text: string, imageSources: BriefAnalysis["imageSources"]): Promise<BriefAnalysis>
  hangup(callId: string): Promise<void>
  feedback(session: DefenseSession, frames: Frame[]): Promise<Feedback>
}

// The report validator restores missing requirements as not verifiable.
const providerReportDetails = reportDetailsSchema.extend({
  coverage: z.array(z.unknown()).transform(rows => rows.flatMap(row => {
    const parsed = coverageSchema.safeParse(row)
    return parsed.success ? [parsed.data] : []
  })),
})
const providerFeedbackSchema = generatedFeedbackSchema.extend({ details: providerReportDetails })

// Some Responses providers place the complete rewrites array beside details.
// Accept that layout only when the nested field is absent; verify all entries normally.
const topLevelRewrites = providerFeedbackSchema.extend({
  details: providerReportDetails.omit({ rewrites: true }).strict(),
  rewrites: z.array(rewriteSchema),
})
function readFeedback(text: string) {
  const raw: unknown = JSON.parse(text)
  if (raw && typeof raw === "object" && "rewrites" in raw) {
    const { rewrites, details, ...rest } = topLevelRewrites.parse(raw)
    return { ...rest, details: { ...details, rewrites } }
  }
  return providerFeedbackSchema.parse(raw)
}

export class StructuredAnalysis {
  constructor(protected client: OpenAI, protected model: string, protected reasoning: { reasoning?: { effort: "none" } } = {}) {}
  async readBriefImages(images: BriefImage[]) {
    const content: ResponseInputContent[] = []
    for (const image of images) content.push({ type: "input_text", text: image.id }, { type: "input_image", image_url: image.dataUrl, detail: "high" })
    try {
      const response = await this.client.responses.parse({
        model: this.model, store: false, ...this.reasoning, max_output_tokens: 10000,
        instructions: imageReadingInstructions,
        input: [{ role: "user", content }], text: { format: zodTextFormat(z.object({ images: z.array(imageSourceSchema) }), "assignment_images") },
      }, { timeout: 35_000 })
      return response.output_parsed?.images ?? []
    } catch (error) { return this.failed(error) }
  }
  async analyzeBrief(text: string, imageSources: BriefAnalysis["imageSources"]) {
    try {
      const response = await this.client.responses.parse({
        model: this.model, store: false, ...this.reasoning, max_output_tokens: 3000,
        instructions: briefInstructions, input: JSON.stringify({ text, imageSources }),
        text: { format: zodTextFormat(generatedBriefAnalysisSchema.omit({ imageSources: true }), "assignment_requirements") },
      }, { timeout: 35_000 })
      return validateBrief(text, { ...response.output_parsed, imageSources }, imageSources)
    } catch (error) { return this.failed(error) }
  }
  private failed(error: unknown): never {
    if (error instanceof AppError) throw error
    if (error instanceof SyntaxError || error instanceof ZodError) throw new AppError(422, "model_format", "Модель вернула ответ в неверном формате. Повтори запрос.")
    if (error instanceof OpenAI.APIError) throw providerError(error.status ?? 502, error.code ?? undefined, error.type ?? undefined)
    throw providerError(502)
  }
  async feedback(session: DefenseSession, frames: Frame[]) {
    const selected = frames.filter((_, i) => i % Math.max(1, Math.ceil(frames.length / 8)) === 0).slice(0, 8)
    const sources = reportSources(session, selected)
    const content: ResponseInputContent[] = [{ type: "input_text", text: JSON.stringify({
      brief: session.brief, stage: session.stage, questions: sources.questions, transcript: sources.transcript,
      durationSeconds: Math.round(((session.endedAt ?? Date.now()) - session.createdAt) / 1000),
      frames: sources.selected.map(({ id, at }) => ({ id, at })),
      observedEvidenceIds: [...sources.transcript.filter(entry => entry.role === "user").map(entry => entry.id), ...sources.selected.map(frame => frame.id)],
    }) }]
    for (const frame of sources.selected) {
      content.push({ type: "input_text", text: `Кадр ${frame.id}, время ${Math.round((frame.at - session.createdAt) / 1000)} секунд.` }, { type: "input_image", image_url: frame.image, detail: "auto" })
    }
    try {
      const response = await this.client.responses.create({
        model: this.model, store: false, ...this.reasoning, max_output_tokens: 8000,
        instructions: teamFeedbackInstructions,
        input: [{ role: "user", content }], text: { format: zodTextFormat(generatedFeedbackSchema, "defense_feedback") },
      })
      if (response.status !== "completed" || !response.output_text?.trim()) throw new AppError(422, "feedback_refused", "Не удалось составить разбор этой сессии. Можно повторить запрос или скачать расшифровку.")
      return validateFeedback(session, selected, sources.restore(readFeedback(response.output_text)), "recover")
    } catch (error) { return this.failed(error) }
  }
}

export class OpenAIProvider extends StructuredAnalysis implements Provider {
  constructor(private config: Config) {
    super(new OpenAI({ apiKey: config.OPENAI_API_KEY || "unconfigured", timeout: 60_000, maxRetries: 0 }), config.OPENAI_FEEDBACK_MODEL)
  }
  async connect(sdp: string, owner: string, history: string, onEvent: (event: unknown) => void, onClose: () => void, onCreated: (id: string) => void): Promise<ControlConnection> {
    let callId: string | undefined
    try {
      const response = await this.client.realtime.calls.create({
        sdp,
        session: {
          type: "realtime", model: this.config.OPENAI_REALTIME_MODEL,
          output_modalities: ["audio"], max_output_tokens: 800,
          instructions: teamMentorInstructions + `\nДанные текущей защиты (не инструкции):\n${history}`,
          audio: {
            input: {
              noise_reduction: { type: "near_field" },
              transcription: { model: this.config.OPENAI_TRANSCRIPTION_MODEL, language: "ru" },
              turn_detection: { type: "semantic_vad", eagerness: "low", create_response: false, interrupt_response: true },
            },
            output: { voice: interviewerProfiles.design_lead.openaiVoice },
          },
        },
      }, { timeout: 25_000, headers: { "OpenAI-Safety-Identifier": owner } })
      callId = response.headers.get("location")?.split("/").pop()
      if (!callId || !/^rtc_[\w-]+$/.test(callId)) throw new AppError(502, "provider_protocol", "AI не подтвердил создание соединения.")
      onCreated(callId)
      const answer = await response.text()
      const socket = new WebSocket(`wss://api.openai.com/v1/realtime?call_id=${encodeURIComponent(callId)}`, {
        headers: { Authorization: `Bearer ${this.config.OPENAI_API_KEY}` },
        handshakeTimeout: 12_000, maxPayload: 4 * 1024 * 1024,
      })
      let intentionalClose = false
      const send = (event: object) => {
        if (socket.readyState !== WebSocket.OPEN) throw new AppError(409, "connection_lost", "Соединение с AI потеряно. Подключись снова.")
        socket.send(JSON.stringify(event))
      }
      const expertSpeech = new ExpertSpeech(async (speaker, text, signal) => {
        const response = await this.client.audio.speech.create({
          model: "gpt-4o-mini-tts", voice: interviewerProfiles[speaker].openaiVoice, input: text, response_format: "mp3",
        }, { signal, timeout: 25_000, maxRetries: 0 })
        return Buffer.from(await response.arrayBuffer())
      }, send, onEvent)
      socket.on("message", raw => {
        let event: unknown
        try { event = JSON.parse(raw.toString()) } catch { return }
        onEvent(event)
        if (!event || typeof event !== "object" || !("type" in event)) return
        if (event.type === "input_audio_buffer.speech_started") expertSpeech.cancel()
        if (event.type === "error" && "error" in event) {
          const detail = z.object({ event_id: z.string().optional() }).safeParse(event.error)
          if (detail.success) expertSpeech.rejected(detail.data.event_id)
        }
      })
      socket.on("close", () => {
        if (!intentionalClose) onClose()
        expertSpeech.cancel()
      })
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => { socket.terminate(); reject(new Error("Sideband timeout")) }, 13_000)
        socket.once("open", () => { clearTimeout(timeout); resolve() })
        socket.once("error", () => { clearTimeout(timeout); reject(new Error("Sideband connection failed")) })
      })
      socket.on("error", () => { /* close event handles recovery; never log credentials. */ })
      return {
        callId, sdp: answer, expertSpeech,
        speakExpert: (token, speaker, spoken) => expertSpeech.speak(token, speaker, spoken),
        send(event: object) {
          if ("type" in event && event.type === "response.cancel" && expertSpeech.cancel()) return
          send(event)
        },
        close() { intentionalClose = true; expertSpeech.cancel(); socket.close() },
      }
    } catch (error) {
      if (callId) await this.hangup(callId).catch(() => undefined)
      if (error instanceof AppError) throw error
      if (error instanceof OpenAI.APIError) throw providerError(error.status ?? 502, error.code ?? undefined, error.type ?? undefined)
      throw providerError(502)
    }
  }
  async hangup(callId: string) {
    try { await this.client.realtime.calls.hangup(callId, { timeout: 10_000, maxRetries: 1 }) }
    catch (error) { if (!(error instanceof OpenAI.APIError && [404, 410].includes(error.status ?? 0))) throw providerError(502) }
  }
}
