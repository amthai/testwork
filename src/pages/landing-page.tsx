import { LandingQuote } from "@/components/landing-quote"
import { LandingOpening } from "@/components/landing-opening"
import { LandingProcess } from "@/components/landing-process"
import "./landing-page.css"

const benefits = [
  ["tabler-microphone", "Потренируйся", "отвечать на вопросы"],
  ["tabler-device-desktop", "Проверь понятен", "ли рассказ и презентация"],
  ["tabler-arrow-big-up-lines", "Узнай, что можно", "улучшить в твоей работе"],
]

export function LandingPage({ onStart }: { onStart: () => void }) {
  return <div className="landing-page">
    <main id="main-content">
      <LandingOpening onStart={onStart} />

      <section className="landing-benefits landing-column" aria-labelledby="landing-benefits-title">
        <h2 id="landing-benefits-title" className="type-h1 max-[700px]:type-h2"><span>“Вслух” помогает дизайнерам</span> не волноваться, отрепетировать презентацию и посмотреть,<br className="landing-desktop-break" /> что ждет на реальном собесе</h2>
        <ul>{benefits.map(([icon, first, second]) => <li key={first}>
          <img className="landing-benefit-icon" src={`/landing/${icon}.svg`} width={48} height={48} alt="" />
          <span className="type-text">{first}<br />{second}</span>
        </li>)}</ul>
      </section>

      <LandingProcess />
      <LandingQuote onStart={onStart} />
    </main>
    <footer className="landing-footer type-caption">
      <img className="landing-footer-divider" src="/landing/footer-divider.svg" width={1080} height={1} alt="" />
      <div className="landing-footer-copy">
        <p>«Вслух» работает на ИИ-технологии, у каждой своя задача.<br />GigaAM v3 распознаёт русскую речь, DeepSeek Flash является основным мозгом, Яндекс SpeechKit озвучивает реплики интервьюера.</p>
        <span>Контакты</span>
      </div>
    </footer>
  </div>
}
