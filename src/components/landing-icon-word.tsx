import { useRef, type CSSProperties, type ReactNode } from "react"
import { useInView } from "motion/react"

const icons = {
  laptop: { file: "laptop-macbook.svg", width: 66, height: 66 },
  voice: { file: "person-voice.svg", width: 56, height: 56 },
  checkedBox: { file: "checked-box.svg", width: 56, height: 56 },
  stack: { file: "stack.svg", width: 56, height: 56 },
  document: { file: "document.svg", width: 56, height: 56 },
  chimpanzee: { file: "inline-chimpanzee.webp", width: 272, height: 168, exportScale: 3 },
  pigeons: { file: "inline-pigeons.webp", width: 345, height: 198, exportScale: 3 },
  pistol: { file: "inline-pistol.webp", width: 292, height: 240, exportScale: 3 },
  file: { file: "inline-metal-file.webp", width: 357, height: 198, exportScale: 3 },
}

type LandingIconWordProps = {
  icon: keyof typeof icons
  children: ReactNode
  revealed?: boolean
  delay?: number
}

export function LandingIconWord({ icon, children, revealed, delay }: LandingIconWordProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const image = icons[icon]
  const { file, width, height } = image
  const isPhoto = "exportScale" in image
  const size = isPhoto
    ? { "--landing-inline-icon-size": `calc(${width}em / ${64 * image.exportScale})` } as CSSProperties
    : undefined

  return <span className="landing-icon-word">
    <span
      className={isPhoto ? "landing-inline-icon landing-inline-photo" : "landing-inline-icon"}
      ref={revealed === undefined ? ref : undefined}
      style={size}
    >
      <img
        src={`${import.meta.env.BASE_URL}landing/${file}`}
        width={width}
        height={height}
        alt=""
        data-revealed={revealed ?? inView}
        style={delay === undefined ? undefined : { "--landing-icon-delay": `${delay}ms` } as CSSProperties}
      />
    </span>{"\u00a0"}{children}
  </span>
}
