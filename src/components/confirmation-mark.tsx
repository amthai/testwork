export function ConfirmationMark({ label, variant = "solid" }: { label?: string; variant?: "solid" | "plain" }) {
  return <span className="confirmation-mark" data-variant={variant} role={label ? "img" : undefined}
    aria-label={label} aria-hidden={label ? undefined : true} />
}
