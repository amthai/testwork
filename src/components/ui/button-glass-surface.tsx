import { useEffect, useRef } from "react"
import { motion, useReducedMotion, useSpring, useTransform, type MotionStyle } from "motion/react"

const restingLight = { x: 50.21, y: 18.75 }
const lightSpring = { stiffness: 520, damping: 38, mass: 0.65 }

export function ButtonGlassSurface() {
  const surface = useRef<HTMLSpanElement>(null)
  const reduceMotion = useReducedMotion()
  const x = useSpring(restingLight.x, lightSpring)
  const y = useSpring(restingLight.y, lightSpring)

  const hover = useSpring(0, lightSpring)
  const lightSize = useTransform(hover, [0, 1], ["71.48% 92.5%", "32% 134%"])

  useEffect(() => {
    const control = surface.current?.parentElement
    if (!control || reduceMotion) return

    const followPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch" || control.matches(":disabled, [aria-disabled=true]")) return
      const bounds = control.getBoundingClientRect()
      hover.set(1)
      x.set(100 * (event.clientX - bounds.left) / bounds.width)
      y.set(100 * (event.clientY - bounds.top) / bounds.height)
    }
    const resetLight = () => {
      hover.set(0)
      x.set(restingLight.x)
      y.set(restingLight.y)
    }
    control.addEventListener("pointerenter", followPointer)
    control.addEventListener("pointermove", followPointer)
    control.addEventListener("pointerleave", resetLight)
    control.addEventListener("pointercancel", resetLight)
    return () => {
      control.removeEventListener("pointerenter", followPointer)
      control.removeEventListener("pointermove", followPointer)
      control.removeEventListener("pointerleave", resetLight)
      control.removeEventListener("pointercancel", resetLight)
      resetLight()
    }
  }, [hover, reduceMotion, x, y])

  return <motion.span ref={surface} aria-hidden data-slot="button-surface"
    style={{ "--glass-x": x, "--glass-y": y, "--glass-size": lightSize } as MotionStyle} />
}
