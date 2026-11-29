import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react"
import type { PaperShaderElement } from "@paper-design/shaders-react"

import { LandingEffectBoundary } from "@/components/landing-effect-boundary"

const PulsingBorder = lazy(async () => {
  const { PulsingBorder } = await import("@paper-design/shaders-react")
  return { default: PulsingBorder }
})
const arcColors = ["#3791FE", "#BBD9FF", "#6A91FF"]

function SpeakerArcs({ speaker, animated }: { speaker: string, animated: boolean }) {
  const shader = useRef<PaperShaderElement>(null)
  const [context, setContext] = useState({ lost: false, generation: 0 })
  const playing = animated && !context.lost

  useLayoutEffect(() => {
    const host = shader.current
    if (!host) return
    const onLost = (event: Event) => {
      event.preventDefault()
      setContext(current => ({ ...current, lost: true }))
    }
    // The canvas is created inside Paper Shaders. Its program must be rebuilt
    // after a real context loss; ordinary pauses and speaker changes reuse it.
    const onRestored = () => setContext(current => ({ lost: false, generation: current.generation + 1 }))
    host.addEventListener("webglcontextlost", onLost, true)
    host.addEventListener("webglcontextrestored", onRestored, true)
    return () => {
      host.removeEventListener("webglcontextlost", onLost, true)
      host.removeEventListener("webglcontextrestored", onRestored, true)
    }
  }, [context.generation])

  useLayoutEffect(() => {
    if (playing) shader.current?.paperShaderMount?.setFrame(0)
  }, [playing, speaker])

  return <PulsingBorder
    key={context.generation}
    ref={shader}
    className="landing-speaker-arcs"
    style={playing ? undefined : { visibility: "hidden" }}
    minPixelRatio={1.5} maxPixelCount={180_000}
    width="100%" height="100%" aspectRatio="square" roundness={1}
    colors={arcColors} colorBack="#00000000" scale={0.965}
    spots={1} spotSize={0.3} thickness={0.065} softness={0.56}
    intensity={0.75} bloom={0.38} pulse={0.78} speed={playing ? 1.65 : 0} smoke={0}
  />
}

export function LandingSpeakerRing({ speaker, shellReady, animated, fadingOut, onFadeOutComplete }: {
  speaker: string
  shellReady: boolean
  animated: boolean
  fadingOut: boolean
  onFadeOutComplete: () => void
}) {
  return <div
    className="landing-speaker-ring" aria-hidden="true" data-fading-out={fadingOut}
    onAnimationEnd={event => {
      if (fadingOut && event.target === event.currentTarget && event.animationName === "speaker-fade-out") {
        onFadeOutComplete()
      }
    }}
  >
    {shellReady && <LandingEffectBoundary><Suspense fallback={null}>
      <SpeakerArcs speaker={speaker} animated={animated} />
    </Suspense></LandingEffectBoundary>}
  </div>
}
