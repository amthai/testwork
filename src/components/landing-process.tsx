import { Fragment, useRef, type ReactNode } from "react"
import { motion, useScroll, useSpring, useTransform } from "motion/react"
import { LandingIconWord } from "@/components/landing-icon-word"

const steps = [
  {
    id: "assignment",
    lines: [
      <>Вставьте текст <LandingIconWord icon="checkedBox">задания</LandingIconWord></>,
      "или прикрепите скриншоты,",
      <>чтобы <LandingIconWord icon="pigeons">команда</LandingIconWord> понимала,</>,
      "какую задачу вы решали",
    ],
  },
  {
    id: "call",
    lines: [
      "Подключитесь к созвону,",
      <>покажите свои <LandingIconWord icon="stack">решения</LandingIconWord></>,
      "прямо в фигме и ответьте",
      <>на <LandingIconWord icon="pistol">вопросы</LandingIconWord> команды</>,
    ],
  },
  {
    id: "feedback",
    lines: [
      <>Получите <LandingIconWord icon="document">разбор</LandingIconWord> работы,</>,
      "посмотрите, что получилось,",
      "где не хватило аргументов",
      <>и что стоит <LandingIconWord icon="file">доработать</LandingIconWord></>,
      "перед реальной защитой",
    ],
  },
]

function LandingProcessStep({ lines }: { lines: readonly ReactNode[] }) {
  const ref = useRef<HTMLLIElement>(null)
  // Start below the viewport so the text is already visible as it rises into view.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 1.08", "start 0.68"] })
  const opacity = useSpring(scrollYProgress, { visualDuration: 0.18, bounce: 0 })
  const y = useTransform(opacity, [0, 1], [24, 0])

  return <li ref={ref}>
    <motion.p className="landing-process-text" style={{ opacity, y }}>
      {lines.map((line, index) => <Fragment key={index}>
        {index > 0 && <><br className="landing-desktop-break" aria-hidden="true" />{" "}</>}
        {line}
      </Fragment>)}
    </motion.p>
  </li>
}

export function LandingProcess() {
  return <section className="landing-process landing-column" aria-label="Как проходит репетиция">
    <ol className="landing-process-list" role="list">
      {steps.map(({ id, lines }) => <LandingProcessStep key={id} lines={lines} />)}
    </ol>
  </section>
}
