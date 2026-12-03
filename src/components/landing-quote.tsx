import { useEffect, useRef, useState } from "react"
import { scroll } from "motion/react"
import { Button } from "@/components/ui/button"

export function LandingQuote({ onStart }: { onStart: () => void }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const heading = ref.current
    if (visible || !heading) return

    return scroll((_progress, { y }) => {
      const { top, bottom, height } = heading.getBoundingClientRect()
      const viewportHeight = document.documentElement.clientHeight
      const distanceToCenter = top + height / 2 - viewportHeight / 2
      const remainingScroll = y.scrollLength - y.current
      const nearEnd = remainingScroll <= 96 && remainingScroll < distanceToCenter && bottom <= viewportHeight
      if (distanceToCenter <= 0 || nearEnd) setVisible(true)
    })
  }, [visible])

  return <section className="landing-closing landing-column" aria-labelledby="landing-closing-title" data-visible={visible}>
    <h2 id="landing-closing-title" ref={ref} className="landing-quote">
      Видно мой <span className="landing-inline-icon landing-inline-photo">
        <img src={`${import.meta.env.BASE_URL}landing/inline-tv.webp`} width={191} height={180} alt="" />
      </span>{" "}экран?
    </h2>
    <div className="landing-closing-action">
      <Button type="button" size="large" className="landing-action w-full" onClick={onStart}>Да, погнали!</Button>
    </div>
  </section>
}
