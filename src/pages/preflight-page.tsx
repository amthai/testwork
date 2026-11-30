import { useEffect, useRef, useState } from "react"
import { IconAlertCircle, IconArrowLeft, IconLoader2 } from "@tabler/icons-react"
import { motion, useReducedMotion } from "motion/react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ConfirmationMark } from "@/components/confirmation-mark"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { spring } from "@/lib/springs"
import { WorkspaceHeader } from "@/components/workspace-header"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { StreamVideo } from "@/components/stream-video"
import { AssignmentBrief } from "@/components/assignment-brief"
import { canOpenPreparationStep, type PreparationStep } from "@/lib/preparation"
import type { DeviceStatus } from "@/hooks/use-media-session"
import { api, errorMessage } from "@/lib/api"
import type { Bootstrap } from "@/lib/session"
import type { Brief, BriefImage } from "@/lib/methodology"

type PreflightPageProps = {
  briefText: string; briefImages: BriefImage[]; brief: Brief | null
  onBriefText: (text: string) => void; onBriefImages: (images: BriefImage[]) => void; onPreparedBrief: (brief: Brief | null) => void
  microphoneStatus: DeviceStatus; screenStatus: DeviceStatus; microphoneError: string; screenError: string; joinError: string
  isJoining: boolean; screenStream: MediaStream | null
  onRequestMicrophone: () => void; onRequestScreen: () => void; onBack: () => void; onJoin: () => void
  config: Bootstrap | null; onRefreshConfig: () => Promise<void>
}

function statusBadge(status: DeviceStatus) {
  if (status === "ready") return <ConfirmationMark label="Готово" variant="plain" />
  if (status === "requesting") return <Badge variant="solid"><IconLoader2 className="size-3 motion-safe:animate-spin" /> Проверяем</Badge>
  if (["denied", "unsupported", "ended"].includes(status)) return <Badge variant="dot">Не подключено</Badge>
  return null
}
function actionLabel(status: DeviceStatus, idleLabel: string) {
  if (status === "ready") return "Изменить"
  if (status === "requesting") return "Подожди…"
  if (["denied", "unsupported", "ended"].includes(status)) return "Попробовать снова"
  return idleLabel
}
const headings = ["Добавь задание", "Микрофон и экран", "Настройся на защиту"]

export function PreflightPage(props: PreflightPageProps) {
  const { microphoneStatus, screenStatus, microphoneError, screenError, joinError, isJoining, screenStream,
    onRequestMicrophone, onRequestScreen, onBack, onJoin, config, onRefreshConfig, briefText, briefImages, brief, onBriefText, onBriefImages, onPreparedBrief } = props
  const [step, setStep] = useState<PreparationStep>(0)
  const [assignmentBusy, setAssignmentBusy] = useState(false)
  const [accessCode, setAccessCode] = useState("")
  const [accessError, setAccessError] = useState("")
  const [unlocking, setUnlocking] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const reducedMotion = useReducedMotion()
  const microphoneReady = microphoneStatus === "ready"
  const devicesReady = microphoneReady && screenStatus === "ready"
  const available = Boolean(config?.configured && config.authorized)
  const ready = devicesReady && available && Boolean(brief)
  const locked = isJoining || assignmentBusy
  const changeStep = (next: PreparationStep) => {
    if (!locked && canOpenPreparationStep(next, Boolean(brief), devicesReady)) setStep(next)
  }
  useEffect(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0) }, [step])

  return <motion.div className="min-h-svh bg-background" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reducedMotion ? { duration: 0 } : spring.moderate}>
    <WorkspaceHeader current="studio" openInNewTab={locked} onHome={locked ? undefined : onBack} />
    <main id="main-content" className="preflight-layout">
      <Button variant="secondary" disabled={locked} className="w-fit" onClick={() => step === 0 ? onBack() : changeStep((step - 1) as PreparationStep)}><IconArrowLeft />{step === 0 ? "На главную" : "Назад"}</Button>
      <Card className="prep-sheet">
        <CardHeader className="gap-3 px-5 pb-3 pt-6 sm:px-9 sm:pt-8">
          <h1 ref={heading} tabIndex={-1} className="max-w-[550px] type-h1 outline-none">{headings[step]}</h1>
          {step === 2 && <p className="max-w-[570px] type-text text-muted-foreground">Осталось немного подготовки. Не нужен идеальный рассказ — важно объяснить, как ты пришёл к своим решениям.</p>}
        </CardHeader>
        <CardContent className="space-y-5 px-5 sm:px-9">
          {!config && <div role="status" className="rounded-xl border p-4 type-caption">Проверяем доступность сервиса… <Button variant="ghost" onClick={() => { void onRefreshConfig() }}>Повторить проверку</Button></div>}
          {config && !config.configured && <Alert><IconAlertCircle /><AlertTitle>Сервис временно недоступен</AlertTitle><AlertDescription>Попробуй немного позже. <Button variant="ghost" onClick={() => { void onRefreshConfig() }}>Проверить снова</Button></AlertDescription></Alert>}
          {config?.accessRequired && !config.authorized && <form className="space-y-3 rounded-2xl border p-5" onSubmit={async event => {
            event.preventDefault(); setUnlocking(true); setAccessError("")
            try { await api.access(accessCode); setAccessCode(""); await onRefreshConfig() } catch (cause) { setAccessError(errorMessage(cause)) } finally { setUnlocking(false) }
          }}>
            <label className="block type-text" htmlFor="access-code">Код доступа</label><p className="type-text text-muted-foreground">Введи код, который выдал организатор тренировки.</p>
            <div className="flex flex-wrap gap-2"><Input id="access-code" type="password" autoComplete="off" value={accessCode} onChange={event => setAccessCode(event.target.value)} className="min-w-0 flex-1" required maxLength={200} /><Button type="submit" disabled={unlocking}>{unlocking ? "Проверяем…" : "Открыть доступ"}</Button></div>
            {accessError && <p role="alert" className="type-text text-(--danger-text)">{accessError}</p>}
          </form>}

          {step === 0 && <AssignmentBrief text={briefText} images={briefImages} brief={brief} onText={onBriefText} onImages={onBriefImages} onPrepared={onPreparedBrief} disabled={isJoining} canSave={available} onContinue={() => setStep(1)} onBusyChange={setAssignmentBusy} />}

          {step === 1 && <>
            <section aria-labelledby="microphone-label">
              <div className="prep-device-row">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p id="microphone-label" className="type-text">Микрофон</p>
                    {statusBadge(microphoneStatus)}
                  </div>
                  <p className="mt-1 type-text text-muted-foreground">Чтобы ИИ-агент слышал рассказ и ответы.</p>
                </div>
                <Button variant="secondary" disabled={microphoneStatus === "requesting"} onClick={onRequestMicrophone}>{actionLabel(microphoneStatus, "Подключить")}</Button>
              </div>
              {microphoneError && <p role="alert" className="mt-4 type-text text-(--danger-text)">{microphoneError}</p>}
            </section>
            <Separator />
            <section aria-labelledby="screen-label">
              <div className="prep-device-row">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p id="screen-label" className="type-text">Экран с макетами</p>
                    {statusBadge(screenStatus)}
                  </div>
                  <p className="mt-1 type-text text-muted-foreground">Выбери отдельное окно с работой, чтобы показать только макеты.</p>
                </div>
                <Button variant="secondary" disabled={screenStatus === "requesting"} onClick={onRequestScreen}>{actionLabel(screenStatus, "Выбрать экран")}</Button>
              </div>
              {screenError && <p role="status" className="mt-4 type-text text-muted-foreground">{screenError}</p>}
              {screenStatus === "ready" && screenStream && <div className="mt-5"><div className="aspect-video overflow-hidden rounded-xl bg-background"><StreamVideo stream={screenStream} className="size-full object-contain" /></div><p className="mt-2 type-caption text-muted-foreground">Этот экран будет передаваться только во время созвона.</p></div>}
            </section>
          </>}

          {step === 2 && <>
            <div className="space-y-5 pb-1">
              {[
                { icon: "tabler-file-text", title: "Открой работу и первый экран", text: "Подготовь файл с макетами. Начни с задачи и ограничений, затем покажи основной сценарий." },
                { icon: "tabler-message", title: "Объясняй решения, а не только экраны", text: "Почему выбрал этот вариант? На что опирался? Что не успел проверить? К этим вопросам стоит подготовиться." },
                { icon: "tabler-bell-x", title: "Убери всё, что отвлекает", text: "Отключи уведомления, закрой личные вкладки и сообщения. Найди тихое место для разговора." },
              ].map(tip => <div key={tip.title} className="flex gap-4">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary">
                  <img src={`${import.meta.env.BASE_URL}preparation/${tip.icon}.svg`} width={24} height={24} alt="" />
                </div>
                <div>
                  <h2 className="type-h2">{tip.title}</h2>
                  <p className="mt-1 type-text text-muted-foreground">{tip.text}</p>
                </div>
              </div>)}
            </div>
            {!devicesReady && <Alert><IconAlertCircle /><AlertTitle>{microphoneReady ? "Показ экрана остановлен" : "Микрофон отключён"}</AlertTitle><AlertDescription><Button variant="ghost" className="h-auto p-0" onClick={() => changeStep(1)}>Вернуться к подключению</Button></AlertDescription></Alert>}
          </>}
          {joinError && <Alert className="rounded-xl"><IconAlertCircle /><AlertTitle>Не удалось подключиться</AlertTitle><AlertDescription>{joinError}</AlertDescription></Alert>}
        </CardContent>
        {step !== 2 && <p className="mt-8 px-5 type-text text-muted-foreground sm:px-9">
          {step === 0
            ? <>ИИ-агент использует задание как контекст для разговора. Текст с фото распознаёт {config?.provider === "deepseek" ? "DeepSeek" : config?.provider === "openai" ? "OpenAI" : "модель"}. Черновик хранится 24 часа, после звонка задание сохраняется вместе с репетицией. Сами фото остаются во вкладке и передаются только для распознавания.</>
            : "Сейчас доступ к устройствам проверяется локально. Голос и кадры начнут передаваться AI после нажатия «Начать созвон» на следующем шаге."}
        </p>}
        <CardFooter className={`${step === 2 ? "mt-7" : "mt-8"} justify-end px-5 pb-6 pt-0 sm:px-9 sm:pb-8`}>
          <Button size="large" type={step === 0 && !brief ? "submit" : "button"} form={step === 0 && !brief ? "assignment-form" : undefined} className="w-full shrink-0 px-3 sm:w-auto sm:px-5" disabled={locked || !available || (step === 0 ? !brief && briefText.trim().length < 40 && !briefImages.length : !ready)} onClick={() => { if (step === 0 && !brief) return; if (step === 2) onJoin(); else changeStep((step + 1) as PreparationStep) }}>
            {isJoining || assignmentBusy ? <><IconLoader2 className="motion-safe:animate-spin" />{isJoining ? "Подключаемся…" : briefImages.length ? "Готовим фото…" : "Сохраняем…"}</> : step === 0 ? "К подключению" : step === 1 ? "К подготовке" : "Начать созвон"}
          </Button>
        </CardFooter>
      </Card>
    </main>
  </motion.div>
}
