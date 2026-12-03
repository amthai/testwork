import { LandingIconWord } from "@/components/landing-icon-word"

export function LandingTitle() {
  return <h1 id="landing-title" className="landing-title" aria-label="Защити тестовую работу перед AI-командой">
    Защити <LandingIconWord icon="laptop" animate={false}>тестовую</LandingIconWord><br className="landing-desktop-break" />{" "}
    работу перед<br className="landing-desktop-break" />{" "}
    <span className="landing-title-team">AI-командой</span>
  </h1>
}
