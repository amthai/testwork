import assert from "node:assert/strict"
import test from "node:test"

import { LidDragInput } from "../src/lib/lid-drag-input.ts"

test("a fast swipe continues after release and catches up to batched scroll without jumping", () => {
  const lid = new LidDragInput()
  lid.begin(1, 0, 400, 0, 0)
  lid.move(1, 0, 358, 42)
  lid.observeScroll(15)
  lid.move(1, 0, 290, 70)
  assert.equal(lid.sample(15, 75), 83)
  lid.finish(1, 78, 15)

  assert.equal(lid.sample(15, 80), 83)
  assert.ok(lid.sample(15, 96) > 83)
  const beforeBurst = lid.sample(15, 112)
  const afterBurst = lid.sample(340, 128)
  assert.ok(afterBurst > beforeBurst)
  assert.ok(afterBurst - beforeBurst < 55)

  for (let time = 144; time <= 640; time += 16) lid.sample(340, time)
  assert.equal(lid.settling, false)
  assert.equal(lid.sample(340, 656), 340)
})

test("a short flick waits for native scrolling before moving the lid", () => {
  const lid = new LidDragInput()
  lid.sample(300, 0)
  lid.begin(1, 0, 200, 300, 1)
  lid.move(1, 0, 270, 40)
  lid.finish(1, 43, 300)

  assert.equal(lid.sample(300, 48), 300)
  assert.equal(lid.sample(300, 64), 300)
  assert.ok(lid.sample(195, 80) < 300)

  lid.cancel()
  assert.equal(lid.sample(195, 96), 195)
})

test("batched offsets are smoothed on touch screens while desktop follows native scrolling", () => {
  const mobile = new LidDragInput()
  const desktop = new LidDragInput()
  mobile.sample(0, 0, true)
  desktop.sample(0, 0)

  assert.equal(mobile.sample(150, 100, true), 0)
  assert.equal(desktop.sample(150, 100), 150)
  assert.ok(mobile.sample(150, 116, true) > 0)
})
