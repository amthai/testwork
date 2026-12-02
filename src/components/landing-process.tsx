import { Fragment, useLayoutEffect, useRef } from "react"
import { motion, useMotionValue, useScroll, useTransform, type MotionStyle, type MotionValue } from "motion/react"
import { clampScrollProgress, getLandingScrollReveal, getLandingStepReveal, revealFocus, revealStart, useLandingScrollCatchUp, useLandingScrollReveal } from "@/lib/landing-scroll-reveal"

const steps = [
  ["Вставь текст задания", "или прикрепи скриншоты"],
  ["Подключись к созвону", "и покажи свою работу", "как в реальности"],
  ["Ответь на вопросы", "команды и после", "созвона получи разбор"],
]

const entryHeight = 0.86
const exitHeight = 0.22
const travelRate = 0.78
const boundaryLag = 32
const hiddenStep = getLandingScrollReveal(revealStart, revealStart, revealFocus)

type ProcessLayout = {
  centers: number[]
  stageHeight: number
  viewportHeight: number
  startY: number
  travel: number
  pinDistance: number
}

type ProcessFrame = { centers: number[]; stageHeight: number; columnY: number; stageY: number }

function ProcessStep({ lines, index, frame }: { lines: string[]; index: number; frame: MotionValue<ProcessFrame | null> }) {
  const { opacity, transform } = useLandingScrollReveal(() => {
    const current = frame.get()
    if (!current) return hiddenStep
    return getLandingStepReveal(current.stageY + current.columnY, current.stageHeight, current.centers, index)
  })

  return <li>
    <motion.p className="landing-process-text" style={{
      "--landing-step-opacity": opacity,
      "--landing-step-transform": transform,
    } as MotionStyle}>
      {lines.map((line, index) => <Fragment key={line}>
        {index > 0 && <><br className="landing-desktop-break" aria-hidden="true" />{" "}</>}
        {line}
      </Fragment>)}
    </motion.p>
  </li>
}

export function LandingProcess() {
  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const layout = useMotionValue<ProcessLayout | null>(null)
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start end", "end start"] })
  const scrollDistance = useTransform(() => {
    const progress = scrollYProgress.get()
    const current = layout.get()
    if (!current) return 0
    const { viewportHeight, stageHeight, pinDistance } = current
    return progress * (viewportHeight + stageHeight + pinDistance) - viewportHeight
  })
  const pinProgress = useTransform(() => clampScrollProgress(scrollDistance.get() / (layout.get()?.pinDistance || 1)))
  const motionProgress = useLandingScrollCatchUp(pinProgress)
  const frame = useTransform(() => {
    const distance = scrollDistance.get()
    const progress = motionProgress.get()
    const current = layout.get()
    if (!current) return null
    const endY = current.startY - current.travel
    // Keep fast scroll reversals within the space reserved by the neighboring sections.
    const minY = current.startY - Math.max(0, distance) - boundaryLag
    const maxY = endY + Math.max(0, current.pinDistance - distance) + boundaryLag
    return {
      centers: current.centers,
      stageHeight: current.stageHeight,
      columnY: Math.min(maxY, Math.max(minY, current.startY - progress * current.travel)),
      // Outside the sticky interval, the stage moves with the rest of the page.
      stageY: Math.max(0, -distance) - Math.max(0, distance - current.pinDistance),
    }
  })
  const transform = useTransform(() => `translate3d(0, ${frame.get()?.columnY ?? 0}px, 0)`)

  useLayoutEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const list = listRef.current
    if (!track || !stage || !list) return

    const preference = window.matchMedia("(prefers-reduced-motion: no-preference)")
    const measure = () => {
      if (!preference.matches) {
        layout.set(null)
        return
      }

      const stageHeight = stage.clientHeight
      const centers = Array.from(list.querySelectorAll<HTMLLIElement>(":scope > li"), row => row.offsetTop + row.offsetHeight / 2)
      const firstCenter = centers[0]
      const lastCenter = centers[centers.length - 1]
      const startY = stageHeight * entryHeight - firstCenter
      const travel = lastCenter - firstCenter + stageHeight * (entryHeight - exitHeight)
      const pinDistance = Math.round(travel / travelRate)
      const focusTravel = stageHeight * (entryHeight - revealFocus)
      const gapGrowthToFocus = focusTravel * (pinDistance / travel - 1)
      const lastBottomAtRelease = stageHeight * exitHeight + list.offsetHeight - lastCenter
      track.style.setProperty("--landing-process-track-height", `${stageHeight + pinDistance}px`)
      track.style.setProperty("--landing-process-leading-space", `${startY}px`)
      track.style.setProperty("--landing-process-trailing-space", `${stageHeight * (0.5 - exitHeight)}px`)
      track.style.setProperty("--landing-process-gap-base", `${stageHeight - lastBottomAtRelease - gapGrowthToFocus}px`)
      if (!layout.get()) motionProgress.jump(clampScrollProgress(-track.getBoundingClientRect().top / pinDistance))
      layout.set({
        centers,
        stageHeight,
        viewportHeight: document.documentElement.clientHeight,
        startY,
        travel,
        pinDistance,
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    observer.observe(list)
    window.addEventListener("resize", measure)
    preference.addEventListener("change", measure)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
      preference.removeEventListener("change", measure)
    }
  }, [layout, motionProgress])

  return <section ref={trackRef} className="landing-process landing-column" aria-label="Как проходит репетиция">
    <div ref={stageRef} className="landing-process-stage">
      <motion.ol ref={listRef} className="landing-process-list" role="list" style={{ transform }}>
        {steps.map((lines, index) => <ProcessStep key={lines[0]} lines={lines} index={index} frame={frame} />)}
      </motion.ol>
    </div>
  </section>
}
