import { useRef } from "react"
import { useInView } from "motion/react"

export function LandingQuote() {
  const ref = useRef<HTMLParagraphElement>(null)
  const visible = useInView(ref, { once: true, amount: 0.2 })

  return <p ref={ref} className="landing-quote type-title max-[700px]:type-h1" data-visible={visible}>
    <span>Privet! Vidno</span>
    <span>moi ekran?</span>
  </p>
}
