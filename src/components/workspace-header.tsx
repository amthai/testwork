import { useContext, type ReactNode } from "react"
import { Logo } from "@/components/logo"
import { Button } from "@/components/ui/button"
import { HasRehearsalsContext } from "@/lib/history-availability"

type Props = {
  current: "landing" | "studio" | "history"
  openInNewTab?: boolean
  onHome?: () => void
  onLogoReady?: () => void
  stillLogo?: boolean
  children?: ReactNode
}

export function WorkspaceHeader({ current, openInNewTab, onHome, onLogoReady, stillLogo, children }: Props) {
  const hasRehearsals = useContext(HasRehearsalsContext)
  const landing = current === "landing"
  const linkProps = openInNewTab ? { target: "_blank", rel: "noopener", title: "Откроется в новой вкладке" } : undefined
  return <header className={landing ? "workspace-header landing-brand" : "workspace-header"}>
    <div className="header-inner">
      {landing ? <div className="workspace-logo"><Logo onReady={onLogoReady} forceStill={stillLogo} /></div> : onHome ? (
        <button type="button" className="workspace-logo" aria-label="Вслух — на главную" onClick={onHome}><Logo /></button>
      ) : (
        <a {...linkProps} href="#studio" className="workspace-logo" aria-label="Вслух — на главную"><Logo /></a>
      )}
      {!landing && hasRehearsals && <nav className="workspace-nav" aria-label="Разделы «Вслух»">
        <Button asChild variant="secondary" className="workspace-history-link">
          <a {...linkProps} href="#history" aria-current={current === "history" ? "page" : undefined}>Мои репетиции</a>
        </Button>
      </nav>}
      {children && <div className="header-end">{children}</div>}
    </div>
  </header>
}
