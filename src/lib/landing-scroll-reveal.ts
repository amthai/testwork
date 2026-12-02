import { useEffect } from "react"
import { animate, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "motion/react"

export const revealFocus = 0.55
export const revealStart = 0.6

export function clampScrollProgress(value: number) {
  return Math.max(0, Math.min(1, value))
}

function smoothProgress(value: number) {
  const progress = clampScrollProgress(value)
  return progress * progress * (3 - 2 * progress)
}

export function getLandingScrollReveal(position: number, start: number, focus: number, end?: number) {
  const entrance = smoothProgress((start - position) / (start - focus))
  const exit = end === undefined ? 1 : smoothProgress((position - end) / (focus - end))

  return { opacity: entrance * exit, transform: `scale(${0.88 + 0.12 * entrance})` }
}

function stepStart(height: number, center: number, previousCenter?: number) {
  const entranceDistance = (revealStart - revealFocus) * height
  const availableDistance = previousCenter === undefined ? entranceDistance : (center - previousCenter) / 2
  return revealFocus * height - center + Math.min(entranceDistance, availableDistance)
}

export function getLandingStepReveal(columnTop: number, height: number, centers: readonly number[], index: number) {
  const center = centers[index]
  const nextCenter = centers[index + 1]
  const start = stepStart(height, center, centers[index - 1])
  // The next step's entrance and this step's exit share a boundary on the same column.
  const end = nextCenter === undefined ? -center : Math.max(-center, stepStart(height, nextCenter, center))
  return getLandingScrollReveal(columnTop, start, revealFocus * height - center, end)
}

export function useLandingScrollReveal(readAppearance: () => ReturnType<typeof getLandingScrollReveal>) {
  const appearance = useTransform(readAppearance)
  const opacity = useTransform(appearance, value => value.opacity)
  const transform = useTransform(appearance, value => value.transform)
  return { opacity, transform }
}

export function useLandingScrollCatchUp(progress: MotionValue<number>) {
  const smoothed = useMotionValue(progress.get())
  const duration = window.matchMedia("(pointer: coarse)").matches ? 0.24 : 0.42
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")

  useMotionValueEvent(progress, "change", value => {
    if (reducedMotion.matches) {
      smoothed.jump(value)
      return
    }
    animate(smoothed, value, { type: "tween", duration, ease: [0.16, 1, 0.3, 1] })
  })
  useEffect(() => () => smoothed.stop(), [smoothed])

  return smoothed
}
