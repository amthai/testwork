const benefits = [
  ["tabler-microphone", "Потренируйся", "отвечать на вопросы"],
  ["tabler-device-desktop", "Проверь понятен", "ли рассказ и презентация"],
  ["tabler-arrow-big-up-lines", "Узнай, что можно", "улучшить в твоей работе"],
]

export function LandingBenefits() {
  return <section className="landing-benefits landing-column" aria-labelledby="landing-benefits-title">
    <h2 id="landing-benefits-title" className="type-h1 max-[700px]:type-h2"><span>“Вслух” помогает дизайнерам</span> не волноваться, отрепетировать презентацию и посмотреть,<br className="landing-desktop-break" /> что ждет на реальном собесе</h2>
    <ul>{benefits.map(([icon, first, second]) => <li key={first}>
      <img className="landing-benefit-icon" src={`/landing/${icon}.svg`} width={48} height={48} alt="" />
      <span className="type-text">{first}<br />{second}</span>
    </li>)}</ul>
  </section>
}
