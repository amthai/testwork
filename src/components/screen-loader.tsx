import { IconLoader2 } from "@tabler/icons-react"

export function ScreenLoader({ label = "Загрузка экрана" }: { label?: string }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-0 grid place-items-center">
      <IconLoader2 aria-hidden="true" className="size-8 motion-safe:animate-spin" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
