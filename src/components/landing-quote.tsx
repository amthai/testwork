import { useRef, useState } from "react"
import { useMotionValueEvent, useScroll } from "motion/react"
import { Button } from "@/components/ui/button"

export function LandingQuote({ onStart }: { onStart: () => void }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [visible, setVisible] = useState(false)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["center center", "center start"],
  })

  useMotionValueEvent(scrollYProgress, "change", progress => {
    if (!visible && progress > 0) setVisible(true)
  })

  return <section className="landing-closing landing-column" aria-labelledby="landing-closing-title" data-visible={visible}>
    <h2 id="landing-closing-title" ref={ref} className="landing-quote">Видно мой экран?</h2>
    <div className="landing-closing-action">
      <Button type="button" size="large" className="landing-action w-full" onClick={onStart}>Да, погнали!</Button>
    </div>
  </section>
}
