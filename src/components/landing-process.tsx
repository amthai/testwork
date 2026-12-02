import { Fragment, useRef, useState } from "react"
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionStyle } from "motion/react"

const steps = [
  ["Вставь текст задания", "или прикрепи скриншоты"],
  ["Подключись к созвону", "и покажи свою работу", "как в реальности"],
  ["Ответь на вопросы", "команды и после", "созвона получи разбор"],
]

function ProcessStep({ lines, first }: { lines: string[]; first: boolean }) {
  const ref = useRef<HTMLLIElement>(null)
  const [visible, setVisible] = useState(false)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: [first ? "center 60%" : "start 56%", "center 48%", "end 14%"],
  })
  const opacity = useTransform(scrollYProgress, [0.5, 1], [1, 0])

  useMotionValueEvent(scrollYProgress, "change", progress => {
    if (!visible && progress > 0) setVisible(true)
  })

  return <motion.li ref={ref} style={{ "--landing-process-opacity": opacity } as MotionStyle}>
    <p className="landing-process-text" data-visible={visible}>
      {lines.map((line, index) => <Fragment key={line}>
        {index > 0 && <><br className="landing-desktop-break" aria-hidden="true" />{" "}</>}
        {line}
      </Fragment>)}
    </p>
  </motion.li>
}

export function LandingProcess() {
  return <section className="landing-process landing-column" aria-label="Как проходит репетиция">
    <ol className="landing-process-list" role="list">
      {steps.map((lines, index) => <ProcessStep key={lines[0]} lines={lines} first={index === 0} />)}
    </ol>
  </section>
}
