import { useEffect, useMemo, useRef, useState } from "react"
import { ShaderFill, type Shader } from "@figma/expressive-components"
import { LandingEffectBoundary } from "@/components/landing-effect-boundary"
import { manifest, render, setup } from "@/lib/custom-effects/chromatic-metal"
import { isSafari } from "@/lib/safari"

const cycleMilliseconds = 30_000
const material = {
  blurStrength: 3.5, evolution: 0, phase: 0, gradientOffset: 0,
  noiseScale: 26, chromaSepR: 38, heightIntensity: 74, roughness: 0,
  noiseAngle: -67, stretch: 83, gradientRepeats: 2,
}

function createWordmarkShader(image: HTMLImageElement, animated: boolean, onReady?: () => void): Shader {
  let lastInput: GPUTexture | null = null
  let firstFrame = true
  return {
    manifest: { ...manifest, isAnimated: animated },
    params: material,
    setup,
    render(device, frame) {
      const texture = frame.input
      if (!texture) return

      // Upload the SVG once at the actual backing resolution. This also works
      // in WebGPU browsers without the experimental HTML-in-Canvas API.
      if (texture !== lastInput) {
        const mask = document.createElement("canvas")
        mask.width = texture.width
        mask.height = texture.height
        const context = mask.getContext("2d")
        if (!context) return
        const scale = Math.min(mask.width / image.naturalWidth, mask.height / image.naturalHeight)
        const width = image.naturalWidth * scale
        const height = image.naturalHeight * scale
        context.drawImage(image, (mask.width - width) / 2, (mask.height - height) / 2, width, height)
        device.queue.copyExternalImageToTexture(
          { source: mask }, { texture }, [mask.width, mask.height],
        )
        lastInput = texture
      }

      // Evolution shifts the periodic noise in depth; 100% joins 0% exactly.
      const evolution = animated ? ((frame.time % cycleMilliseconds) / cycleMilliseconds) * 100 : 0
      render(device, { ...frame, params: { ...material, evolution } })
      if (firstFrame) {
        firstFrame = false
        onReady?.()
      }
    },
  }
}

function decodeWordmark(file: string) {
  const image = new Image()
  image.src = `${import.meta.env.BASE_URL}landing/${file}`
  return image.decode().then(() => true, () => false)
}

export function Logo({ onReady, forceStill = false }: { onReady?: () => void; forceStill?: boolean }) {
  const [supportsShader] = useState(() => {
    const ua = navigator.userAgent
    const appleMobile = /iPhone|iPad|iPod/.test(ua) ||
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
    return !(appleMobile && isSafari(ua)) && Boolean(navigator.gpu) && typeof ResizeObserverEntry !== "undefined" &&
      "devicePixelContentBoxSize" in ResizeObserverEntry.prototype
  })
  const logo = useRef<HTMLSpanElement>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [animated, setAnimated] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [visible, setVisible] = useState(false)
  const [shaderFailed, setShaderFailed] = useState(false)
  const [fallbackStill, setFallbackStill] = useState(false)
  const useShader = supportsShader && !shaderFailed && !forceStill

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updateMotion = () => setAnimated(!motion.matches)
    updateMotion()
    motion.addEventListener("change", updateMotion)

    let onScreen = false
    const updateVisibility = () => setVisible(onScreen && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      updateVisibility()
    })
    if (logo.current) observer.observe(logo.current)
    document.addEventListener("visibilitychange", updateVisibility)
    return () => {
      motion.removeEventListener("change", updateMotion)
      document.removeEventListener("visibilitychange", updateVisibility)
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!onReady || useShader) return
    let active = true
    async function prepareFallback() {
      const animate = animated && !forceStill
      const decoded = await decodeWordmark(animate ? "wordmark-metal.webp" : "wordmark-metal-still.webp")
      if (!active) return
      if (animate && !decoded) {
        setFallbackStill(true)
        await decodeWordmark("wordmark-metal-still.webp")
      }
      if (active) onReady?.()
    }
    void prepareFallback()
    return () => { active = false }
  }, [animated, forceStill, onReady, useShader])

  const shader = useMemo(() => useShader && image
    ? createWordmarkShader(image, animated, onReady)
    : null, [image, animated, onReady, useShader])
  return <span ref={logo} role="img" aria-label="Вслух" className="brand-wordmark"
    data-still-material={forceStill || fallbackStill || undefined}
    data-show-material={visible && (image || shaderFailed || forceStill) ? true : undefined}>
    <img width={182} height={38} alt="" src={`${import.meta.env.BASE_URL}landing/wordmark.svg`}
      onLoad={event => setImage(event.currentTarget)} onError={() => setShaderFailed(true)} />
    {visible && shader && <LandingEffectBoundary onError={() => setShaderFailed(true)}>
      <ShaderFill shader={shader} />
    </LandingEffectBoundary>}
  </span>
}
