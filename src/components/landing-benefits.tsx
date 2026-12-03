import { LandingIconWord } from "@/components/landing-icon-word"

const benefits = [
  ["tabler-microphone", "Потренируйся", "отвечать на вопросы"],
  ["tabler-device-desktop", "Проверь понятен", "ли рассказ и презентация"],
  ["tabler-arrow-big-up-lines", "Узнай, что можно", "улучшить в твоей работе"],
]

export function LandingBenefits() {
  return <section className="landing-benefits landing-column" aria-labelledby="landing-benefits-title">
    <h2 id="landing-benefits-title">
      “Вслух” помогает<br className="landing-desktop-break" />{" "}
      дизайнерам не волноваться,<br className="landing-desktop-break" />{" "}
      <LandingIconWord icon="voice">отрепети&shy;ровать</LandingIconWord><br className="landing-desktop-break" />{" "}
      презентацию и посмотреть,<br className="landing-desktop-break" />{" "}
      что ждет на <LandingIconWord icon="chimpanzee">реальном</LandingIconWord><br className="landing-desktop-break" />{" "}
      собесе
    </h2>
    <ul>{benefits.map(([icon, first, second]) => <li key={first}>
      <img className="landing-benefit-icon" src={`/landing/${icon}.svg`} width={48} height={48} alt="" />
      <span className="type-text">{first}<br />{second}</span>
    </li>)}</ul>
  </section>
}
