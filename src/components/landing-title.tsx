import { Fragment, useRef, type CSSProperties } from "react"
import { useInView } from "motion/react"

const title = "Защити тестовую работу\nперед AI-командой"

function layoutTitle(text: string) {
  const segmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("ru", { granularity: "grapheme" })
    : undefined
  let index = 0

  return text.split("\n").map(line => (line.match(/\S+\s*/gu) ?? []).map(word => {
    const graphemes = segmenter
      ? Array.from(segmenter.segment(word), ({ segment }) => segment)
      : Array.from(word)

    return { word, glyphs: graphemes.map(glyph => ({ glyph, index: index++ })) }
  }))
}

const lines = layoutTitle(title)

export function LandingTitle() {
  const ref = useRef<HTMLHeadingElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.2 })

  return <h1 id="landing-title" ref={ref} className="landing-title" aria-label={title.replace("\n", " ")} data-revealed={inView}>
    <span aria-hidden="true">
      {lines.map((words, lineIndex) => <Fragment key={lineIndex}>
        {lineIndex > 0 && <><br className="landing-desktop-break" />{" "}</>}
        {words.map(({ word, glyphs }) => <span className="serega-gentle__word" key={word}>
          {glyphs.map(({ glyph, index }) => <span
            className="serega-gentle__unit"
            key={index}
            style={{ "--glyph-index": index } as CSSProperties}
          >{glyph}</span>)}
        </span>)}
      </Fragment>)}
    </span>
  </h1>
}
