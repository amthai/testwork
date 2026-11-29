// Positions are in CSS pixels and times are in milliseconds.
const maxScrollSpeed = 3.4
const predictionWindow = 100
const nativeIdleDelay = 170

function limitSpeed(speed: number) {
  return Math.min(maxScrollSpeed, Math.max(-maxScrollSpeed, speed))
}

type Release = {
  position: number
  time?: number
  native?: { scroll: number, time: number, speed: number, origin: number }
  awaitingScrollFrom?: number
  speed: number
}

export class LidDragInput {
  private touch?: {
    id: number
    startScroll: number
    startX: number
    startY: number
    x: number
    y: number
    movedAt: number
    speed: number
    anchor?: { scroll: number, y: number }
  }
  private displayed?: number
  private release?: Release
  private lastNative?: { scroll: number, time: number }

  begin(id: number, x: number, y: number, scroll: number, time: number) {
    this.release = undefined
    this.touch = { id, startScroll: scroll, startX: x, startY: y, x, y, movedAt: time, speed: 0 }
  }

  move(id: number, x: number, y: number, time: number) {
    const touch = this.touch
    if (!touch || touch.id !== id) return false
    const dt = time - touch.movedAt
    if (dt > 0) {
      const weight = 1 - Math.exp(-dt / 32)
      touch.speed += (limitSpeed((touch.y - y) / dt) - touch.speed) * weight
      touch.movedAt = time
    }
    touch.x = x
    touch.y = y
    return Boolean(touch.anchor)
  }

  observeScroll(scroll: number) {
    const touch = this.touch
    if (!touch || touch.anchor) return
    const dy = touch.startY - touch.y
    if (dy * (scroll - touch.startScroll) > 0 && Math.abs(dy) > Math.abs(touch.x - touch.startX)) {
      touch.anchor = { scroll, y: touch.y }
    }
  }

  finish(id: number, time: number, scroll: number) {
    const touch = this.touch
    if (!touch || touch.id !== id) return
    this.observeScroll(scroll)
    const speed = touch.speed * Math.exp(-Math.max(0, time - touch.movedAt) / 45)
    const distance = Math.abs(touch.y - touch.startY)
    const verticalFlick = distance > 24 && distance > Math.abs(touch.x - touch.startX) && Math.abs(speed) > 0.35
    if (this.displayed !== undefined && (touch.anchor || verticalFlick)) {
      this.release = {
        position: this.displayed,
        speed,
        awaitingScrollFrom: touch.anchor ? undefined : touch.startScroll,
      }
    }
    this.touch = undefined
  }

  cancel() {
    this.touch = undefined
    this.release = undefined
  }

  get settling() {
    return Boolean(this.release)
  }

  sample(scroll: number, time: number, smoothTouchScroll = false) {
    const touch = this.touch
    const lastNative = this.lastNative
    if (!lastNative || scroll !== lastNative.scroll) {
      this.lastNative = { scroll, time }
    }
    if (smoothTouchScroll && !touch && !this.release && lastNative && this.displayed !== undefined) {
      const delay = time - lastNative.time
      const distance = scroll - lastNative.scroll
      if (delay >= 40 && delay <= 210 && Math.abs(distance) >= 64) {
        const speed = limitSpeed(distance / delay)
        this.release = { position: this.displayed, speed, native: { scroll, time, speed, origin: scroll } }
      }
    }
    let top = scroll
    if (touch?.anchor) {
      top = touch.anchor.scroll + touch.anchor.y - touch.y
    } else if (this.release) {
      top = this.sampleRelease(this.release, scroll, time)
    }
    this.displayed = top
    return top
  }

  private sampleRelease(release: Release, scroll: number, time: number) {
    const previous = release.position
    const dt = Math.max(0, Math.min(25, time - (release.time ?? time)))
    release.time = time
    let sample = release.native
    if (!sample) {
      sample = { scroll, time, speed: release.speed, origin: previous }
    } else if (scroll !== sample.scroll) {
      sample = { scroll, time, speed: limitSpeed((scroll - sample.scroll) / Math.max(1, time - sample.time)), origin: scroll }
    }
    release.native = sample
    const age = time - sample.time
    if (release.awaitingScrollFrom !== undefined) {
      if (scroll === release.awaitingScrollFrom && age < nativeIdleDelay) return previous
      release.awaitingScrollFrom = undefined
    }
    let target = scroll
    if (age < nativeIdleDelay && Math.abs(sample.speed) > 0.07) {
      const ahead = Math.min(age, predictionWindow)
      target = sample.origin + sample.speed * ahead * (1 - ahead / 340)
      // Stay with the direction of momentum while Safari may still publish a batched offset.
      target = sample.speed > 0 ? Math.max(target, previous) : Math.min(target, previous)
    }
    const difference = target - previous
    release.position += limitSpeed(difference / Math.max(18, dt)) * dt
    if (age >= nativeIdleDelay && Math.abs(release.position - scroll) < 0.5) {
      this.release = undefined
      return scroll
    }
    return release.position
  }
}
