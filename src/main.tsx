import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FluidProvider } from '@/lib/fluid-provider'
import { TooltipProvider } from '@/components/ui/tooltip'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider delayDuration={350}>
      <FluidProvider shape="pill">
        <App />
      </FluidProvider>
    </TooltipProvider>
  </StrictMode>,
)
