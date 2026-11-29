import { Fragment, useId, useRef } from "react"
import { useInView } from "motion/react"

import { handwritingWords } from "@/lib/landing-handwriting"

export function LandingHandwriting() {
  const ref = useRef<HTMLParagraphElement>(null)
  const prefix = useId()
  const visible = useInView(ref, { once: true, amount: 0.2 })

  return <p className="landing-script" ref={ref} data-writing={visible}>
    <span className="landing-script-content">
      {handwritingWords.map(({ word, advance, glyphs, startsLine }, wordIndex) => (
        <Fragment key={wordIndex}>
          {wordIndex > 0 && (startsLine ? <br /> : " ")}
          <span className="landing-pen-anchor" aria-hidden="true">
            <svg width={`${advance / 100}em`} height="1em" viewBox={`0 -80 ${advance} 100`}>
              {glyphs.map(({ character, x, strokes }, index) => {
                const maskId = `${prefix}-${wordIndex}-${index}`
                const lastStroke = strokes[strokes.length - 1]
                return <g key={index} transform={`translate(${x} 0)`}>
                  <mask id={maskId} maskUnits="userSpaceOnUse" x="-18" y="-85" width="110" height="110">
                    {strokes.map(({ path, duration, delay }) => (
                      <path key={path} className="landing-pen-stroke" d={path} pathLength={1}
                        style={{ animationDuration: `${duration}ms`, animationDelay: `${delay}ms` }} />
                    ))}
                    <rect x="-18" y="-85" width="110" height="110" fill="white" className="landing-pen-fill"
                      style={{ animationDelay: `${lastStroke.delay + lastStroke.duration}ms` }} />
                  </mask>
                  <text fontSize={100} fill="white" mask={`url(#${maskId})`}>{character}</text>
                </g>
              })}
            </svg>
          </span>
          <span className="landing-script-text">{word}</span>
        </Fragment>
      ))}
    </span>
  </p>
}
