import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { useInView, useReducedMotion } from "motion/react"

import { Button } from "@/components/ui/button"
import { LandingSpeakerRing } from "@/components/landing-speaker-ring"
import { LandingTitle } from "@/components/landing-title"
import { WorkspaceHeader } from "@/components/workspace-header"
import { VoicePortrait } from "@/components/voice-portrait"
import { HasRehearsalsContext } from "@/lib/history-availability"
import { interviewerPortraits, type InterviewerPortrait } from "@/lib/interviewers"
import { LidDragInput } from "@/lib/lid-drag-input"
import type { createLidShell } from "@/lib/lid-shell"
import { isSafari } from "@/lib/safari"

const team = [
  { portrait: interviewerPortraits.cpo, label: "CPO" },
  { portrait: interviewerPortraits.design_lead, label: "Дизайн-лид" },
  { portrait: interviewerPortraits.product_manager, label: "Продакт-менеджер" },
  { portrait: interviewerPortraits.systems_analyst, label: "Аналитик" },
]

const openingDistance = 520
const speakerFadeMs = 350
const openingLoadTimeoutMs = 10_000
const openingImages = ".landing-team img, .landing-team-spill img, .landing-title img"

function LandingTeamGrid({ open, shellReady }: { open: boolean, shellReady: boolean }) {
  const gridRef = useRef<HTMLDivElement>(null)
  const inView = useInView(gridRef)
  const reducedMotion = useReducedMotion()
  // Move the mounted ring under the active portrait's crop. Changing a portal's
  // target instead would remount the shader and compile its program every turn.
  const [ringHost] = useState(() => document.createElement("div"))
  const placeRing = useCallback((portrait: HTMLDivElement | null) => {
    if (!portrait) return
    portrait.prepend(ringHost)
    return () => ringHost.remove()
  }, [ringHost])

  const [speaker, setSpeaker] = useState<InterviewerPortrait>("design-lead")
  const [fadingOut, setFadingOut] = useState(false)
  const remaining = useRef<InterviewerPortrait[]>(team.map(({ portrait }) => portrait).filter(role => role !== "design-lead"))

  useEffect(() => {
    if (!inView || fadingOut || !(open || reducedMotion || gridRef.current?.closest("[data-static-lid]"))) return
    const turnDuration = 2000 + Math.random() * 4000
    const fadeDuration = reducedMotion ? 0 : speakerFadeMs
    const timeout = window.setTimeout(() => setFadingOut(true), turnDuration - fadeDuration)
    return () => window.clearTimeout(timeout)
  }, [inView, open, reducedMotion, fadingOut, speaker])

  function passTurn() {
    if (!remaining.current.length) remaining.current = team.map(({ portrait }) => portrait)
    const candidates = remaining.current.filter(role => role !== speaker)
    const next = candidates[Math.floor(Math.random() * candidates.length)]
    remaining.current = remaining.current.filter(role => role !== next)
    setSpeaker(next)
    setFadingOut(false)
  }

  return <div className="landing-team-grid" ref={gridRef} style={{ "--speaker-fade": `${speakerFadeMs}ms` } as CSSProperties}>
    {team.map(({ portrait, label }) => <figure key={portrait}>
      <div className="landing-portrait-focus">
        <div className="landing-portrait" ref={portrait === speaker ? placeRing : undefined}>
          <span className="landing-portrait-crop">
            <VoicePortrait portrait={portrait} />
          </span>
        </div>
      </div>
      <figcaption className="type-text max-[700px]:type-caption">{label}</figcaption>
    </figure>)}
    {createPortal(<LandingSpeakerRing
      speaker={speaker}
      shellReady={shellReady}
      animated={inView && open && shellReady}
      fadingOut={fadingOut}
      onFadeOutComplete={passTurn}
    />, ringHost)}
  </div>
}

export function LandingOpening({ onStart, pending, onReady }: { onStart: () => void; pending: boolean; onReady: () => void }) {
  const hasRehearsals = useContext(HasRehearsalsContext)
  const stageRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settleUnloadedShell = useRef<(() => void) | null>(null)
  const [open, setOpen] = useState(false)
  const [shellState, setShellState] = useState<"loading" | "ready" | "static">("loading")
  const [logoReady, setLogoReady] = useState(false)
  const [media, setMedia] = useState<{ reflectionReady: boolean } | null>(null)
  const [expired, setExpired] = useState(false)
  const shellReady = shellState === "ready"
  const markLogoReady = useCallback(() => setLogoReady(true), [])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let active = true
    const images = Array.from(stage.querySelectorAll<HTMLImageElement>(openingImages))
    const decoded = images.map(async image => {
      try {
        await image.decode()
        return true
      } catch {
        const available = image.complete && image.naturalWidth > 0
        if (active && !available) image.setAttribute("data-hero-image-unavailable", "")
        return available
      }
    })
    void Promise.all([Promise.all(decoded), document.fonts.ready]).then(([available]) => {
      if (active) setMedia(current => current ?? {
        reflectionReady: images.every((image, index) => !image.closest(".landing-team-spill") || available[index]),
      })
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!pending) return
    const timeout = window.setTimeout(() => {
      settleUnloadedShell.current?.()
      const stage = stageRef.current
      if (document.fonts.status === "loading") stage?.setAttribute("data-hero-fallback-font", "")
      stage?.querySelectorAll<HTMLImageElement>(openingImages).forEach(image => {
        if (!image.complete || !image.naturalWidth) image.setAttribute("data-hero-image-unavailable", "")
      })
      setMedia(current => current ?? { reflectionReady: false })
      setExpired(true)
    }, openingLoadTimeoutMs)
    return () => window.clearTimeout(timeout)
  }, [pending])

  useEffect(() => {
    if (pending && (expired || (logoReady && media && shellState !== "loading"))) onReady()
  }, [expired, logoReady, media, onReady, pending, shellState])

  useLayoutEffect(() => {
    const stage = stageRef.current
    const scene = sceneRef.current
    const canvas = canvasRef.current
    if (!stage || !scene || !canvas) return
    const track = stage.parentElement
    const motionPreference = matchMedia("(prefers-reduced-motion: no-preference)")
    const compactScreen = matchMedia("(max-width: 700px), (hover: none) and (pointer: coarse)")
    const touchScroll = matchMedia("(pointer: coarse)")
    const safari = isSafari(navigator.userAgent)
    let shell: ReturnType<typeof createLidShell> | undefined
    let generation = 0
    let viewportKey = ""
    let pinStart = 0
    let fold: number | undefined
    let frame: number | null = null
    let needsMeasure = true
    const drag = new LidDragInput()

    const measure = () => {
      // Only measure normal-flow geometry. The rotating face has a different
      // projected height at every scroll position.
      const { width, height, bottom } = scene.getBoundingClientRect()
      const tail = Math.max(0, stage.getBoundingClientRect().bottom - bottom)
      track?.style.setProperty("--lid-tail", `${tail}px`)
      if (!motionPreference.matches || track?.hasAttribute("data-static-lid")) return
      const baseRadius = parseFloat(getComputedStyle(scene).getPropertyValue("--lid-radius"))
      const compact = compactScreen.matches
      const radius = compact ? width * baseRadius / 960 : baseRadius
      // Keep a fixed focal distance throughout a stroke. Allow enough space for
      // the nearer edge to project naturally, including on narrow viewports.
      const gutter = Math.max(1, (document.documentElement.clientWidth - width) / 2 - 4)
      const distance = height * Math.max(8, 1 + width / (2 * gutter))
      const anchor = scene.offsetTop + scene.offsetHeight
      const pinTop = Math.min(anchor, Math.max(scene.offsetHeight + 16, document.documentElement.clientHeight - 24))
      pinStart = anchor - pinTop
      stage.style.setProperty("--pin-inset", `${-pinStart}px`)
      scene.style.setProperty("--lid-perspective", `${distance}px`)
      // Drawing the face with the bevel avoids a seam between CSS and WebGL in Safari.
      const meshGlass = compact || safari
      const key = [width, height, radius, distance, window.devicePixelRatio, meshGlass, compact].join("/")
      if (shell && key !== viewportKey && width && height) {
        viewportKey = key
        shell.resize(width, height, radius, distance, meshGlass)
        scene.toggleAttribute("data-mesh-glass", meshGlass)
        scene.toggleAttribute("data-compact-lid", compact)
      }
    }

    const update = () => {
      if (needsMeasure) {
        measure()
        needsMeasure = false
      }
      if (!motionPreference.matches || track?.hasAttribute("data-static-lid")) return
      const scrollTop = drag.sample(window.scrollY, performance.now(), touchScroll.matches)
      const progress = Math.min(1, Math.max(0, (scrollTop - pinStart) / openingDistance))
      const next = 1 - progress * (1 + 0.36 * progress * (1 - progress))
      if (next === fold) return
      if (fold === undefined || (fold < 0.98) !== (next < 0.98)) setOpen(next < 0.98)
      fold = next
      scene.style.setProperty("--lid-fold", String(next))
      shell?.draw(next)
    }

    const scheduleUpdate = () => {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        update()
        if (motionPreference.matches && !track?.hasAttribute("data-static-lid") && drag.settling) scheduleUpdate()
      })
    }

    const scheduleMeasure = () => {
      needsMeasure = true
      scheduleUpdate()
    }

    const showStaticLid = () => {
      track?.setAttribute("data-static-lid", "")
      setShellState("static")
      scheduleMeasure()
    }

    settleUnloadedShell.current = () => {
      if (shell) return
      ++generation
      showStaticLid()
    }

    async function configureShell() {
      const current = ++generation
      shell?.dispose()
      shell = undefined
      viewportKey = ""
      setShellState("loading")
      if (!motionPreference.matches) {
        showStaticLid()
        return
      }
      if (!canvas) return
      try {
        const { createLidShell } = await import("@/lib/lid-shell")
        if (generation !== current) return
        shell = createLidShell(canvas)
        track?.removeAttribute("data-static-lid")
        needsMeasure = true
        // A fresh shell starts closed, including after a context restoration.
        fold = undefined
        update()
        setShellState("ready")
      } catch {
        shell?.dispose()
        shell = undefined
        if (generation === current) showStaticLid()
      }
    }

    const onContextLost = (event: Event) => {
      event.preventDefault()
      showStaticLid()
    }
    canvas.addEventListener("webglcontextlost", onContextLost)
    canvas.addEventListener("webglcontextrestored", configureShell)
    update()
    void configureShell()
    motionPreference.addEventListener("change", configureShell)
    compactScreen.addEventListener("change", scheduleMeasure)
    const onScroll = () => {
      drag.observeScroll(window.scrollY)
      scheduleUpdate()
    }
    const cancelDrag = () => {
      drag.cancel()
      scheduleUpdate()
    }
    const zoomed = () => Math.abs((window.visualViewport?.scale ?? 1) - 1) > 0.01
    const onTouchStart = (event: TouchEvent) => {
      const y = window.scrollY
      if (!motionPreference.matches || track?.hasAttribute("data-static-lid") || event.touches.length !== 1 || zoomed()
        || y < pinStart - window.innerHeight || y > pinStart + openingDistance + window.innerHeight) {
        cancelDrag()
        return
      }
      const point = event.touches[0]
      drag.begin(point.identifier, point.clientX, point.clientY, y, event.timeStamp)
    }
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1 || zoomed()) return cancelDrag()
      const point = event.touches[0]
      if (drag.move(point.identifier, point.clientX, point.clientY, event.timeStamp)) scheduleUpdate()
    }
    const onTouchEnd = (event: TouchEvent) => {
      for (const point of event.changedTouches) drag.finish(point.identifier, event.timeStamp, window.scrollY)
      scheduleUpdate()
    }
    const passive = { passive: true, capture: true }
    window.addEventListener("touchstart", onTouchStart, passive)
    window.addEventListener("touchmove", onTouchMove, passive)
    window.addEventListener("touchend", onTouchEnd, passive)
    window.addEventListener("touchcancel", cancelDrag, passive)
    window.addEventListener("blur", cancelDrag)
    window.addEventListener("scroll", onScroll, { passive: true })
    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(stage)
    const intro = stage.querySelector(".landing-intro")
    if (intro) observer.observe(intro)
    observer.observe(scene)
    window.addEventListener("resize", scheduleMeasure)
    return () => {
      ++generation
      settleUnloadedShell.current = null
      if (frame !== null) cancelAnimationFrame(frame)
      window.removeEventListener("touchstart", onTouchStart, true)
      window.removeEventListener("touchmove", onTouchMove, true)
      window.removeEventListener("touchend", onTouchEnd, true)
      window.removeEventListener("touchcancel", cancelDrag, true)
      window.removeEventListener("blur", cancelDrag)
      window.removeEventListener("scroll", onScroll)
      canvas.removeEventListener("webglcontextlost", onContextLost)
      canvas.removeEventListener("webglcontextrestored", configureShell)
      motionPreference.removeEventListener("change", configureShell)
      compactScreen.removeEventListener("change", scheduleMeasure)
      shell?.dispose()
      observer.disconnect()
      window.removeEventListener("resize", scheduleMeasure)
    }
  }, [])
  return <div className="landing-opening-track" inert={pending} data-lid-ready={shellReady || undefined}
    style={{ "--lid-travel": `${openingDistance}px` } as CSSProperties}>
    <div className="landing-opening-stage" ref={stageRef}>
      <div className="landing-opening-copy">
        <WorkspaceHeader current="landing" onLogoReady={markLogoReady} stillLogo={expired} />
        <section className="landing-intro" aria-labelledby="landing-title">
          <LandingTitle />
          <div className="landing-actions">
            <Button type="button" size="large" className="landing-action" onClick={onStart}>Начать репетицию</Button>
            {hasRehearsals && <Button asChild variant="secondary" size="large" className="landing-action">
              <a href="#history">Мои репетиции</a>
            </Button>}
          </div>
        </section>
      </div>
      <section
        ref={sceneRef}
        className="landing-team-scene landing-column"
        aria-label="Команда интервьюеров"
      >
        <div className="landing-team-spill" data-reflection-ready={media?.reflectionReady || undefined} aria-hidden="true">
          <div className="landing-spill-colors">
            {team.map(({ portrait }) => <img key={portrait} alt=""
              src={`${import.meta.env.BASE_URL}landing/${portrait}.webp`} />)}
          </div>
        </div>
        <canvas ref={canvasRef} className="landing-team-shell" aria-hidden="true" />
        <div className="landing-team-hinge">
          <div className="landing-team">
            <LandingTeamGrid open={open} shellReady={shellReady} />
          </div>
        </div>
      </section>
    </div>
  </div>
}
