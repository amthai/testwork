import { LandingBenefits } from "@/components/landing-benefits"
import { LandingQuote } from "@/components/landing-quote"
import { LandingOpening } from "@/components/landing-opening"
import { LandingProcess } from "@/components/landing-process"
import "./landing-page.css"

export function LandingPage({ onStart }: { onStart: () => void }) {
  return <div className="landing-page">
    <main id="main-content">
      <LandingOpening onStart={onStart} />

      <LandingBenefits />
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
