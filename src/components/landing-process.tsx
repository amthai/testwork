import { Fragment, useRef } from "react"
import { motion, useScroll, useSpring, useTransform } from "motion/react"

const steps = [
  [
    "Вставьте текст задания",
    "или прикрепите скриншоты,",
    "чтобы команда понимала,",
    "какую задачу вы решали",
  ],
  [
    "Подключитесь к созвону,",
    "покажите свои решения",
    "прямо в фигме и ответьте",
    "на вопросы команды",
  ],
  [
    "Получите разбор работы,",
    "посмотрите, что получилось,",
    "где не хватило аргументов",
    "и что стоит доработать",
    "перед реальной защитой",
  ],
]

function LandingProcessStep({ lines }: { lines: readonly string[] }) {
  const ref = useRef<HTMLLIElement>(null)
  // Start below the viewport so the text is already visible as it rises into view.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 1.08", "start 0.68"] })
  const opacity = useSpring(scrollYProgress, { visualDuration: 0.18, bounce: 0 })
  const y = useTransform(opacity, [0, 1], [24, 0])

  return <li ref={ref}>
    <motion.p className="landing-process-text" style={{ opacity, y }}>
      {lines.map((line, index) => <Fragment key={line}>
        {index > 0 && <><br className="landing-desktop-break" aria-hidden="true" />{" "}</>}
        {line}
      </Fragment>)}
    </motion.p>
  </li>
}

export function LandingProcess() {
  return <section className="landing-process landing-column" aria-label="Как проходит репетиция">
    <ol className="landing-process-list" role="list">
      {steps.map(lines => <LandingProcessStep key={lines[0]} lines={lines} />)}
    </ol>
  </section>
}
