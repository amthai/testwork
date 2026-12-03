import { useCallback, useState } from "react"
import { LandingBenefits } from "@/components/landing-benefits"
import { LandingQuote } from "@/components/landing-quote"
import { LandingOpening } from "@/components/landing-opening"
import { LandingProcess } from "@/components/landing-process"
import "./landing-page.css"

function LandingSkeleton() {
  return <div className="landing-skeleton" role="status">
    <span className="sr-only">Загружается главная страница</span>
    <div className="landing-skeleton-logo" />
    <div className="landing-skeleton-copy">
      <div className="landing-skeleton-title">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="landing-skeleton-action" />
    </div>
    <div className="landing-skeleton-lid" />
  </div>
}

export function LandingPage({ onStart }: { onStart: () => void }) {
  const [openingReady, setOpeningReady] = useState(false)
  const revealOpening = useCallback(() => setOpeningReady(true), [])
  return <div className="landing-page" data-opening-pending={!openingReady || undefined}>
    <main id="main-content">
      {!openingReady && <LandingSkeleton />}
      <LandingOpening onStart={onStart} pending={!openingReady} onReady={revealOpening} />
      {openingReady && <>
        <LandingBenefits />
        <LandingProcess />
        <LandingQuote onStart={onStart} />
      </>}
    </main>
    {openingReady && <footer className="landing-footer type-caption">
      <img className="landing-footer-divider" src="/landing/footer-divider.svg" width={1080} height={1} alt="" />
      <div className="landing-footer-copy">
        <p>«Вслух» работает на ИИ-технологии, у каждой своя задача.<br />GigaAM v3 распознаёт русскую речь, DeepSeek Flash является основным мозгом, Яндекс SpeechKit озвучивает реплики интервьюера.</p>
        <span>Контакты</span>
      </div>
    </footer>}
  </div>
}
