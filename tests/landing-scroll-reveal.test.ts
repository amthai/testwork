import assert from "node:assert/strict"
import test from "node:test"

import { getLandingStepReveal, revealFocus, revealStart } from "../src/lib/landing-scroll-reveal.ts"

test("landing steps reveal in order without overlapping during either scroll direction", () => {
  const layouts = [
    { height: 720, centers: [80, 410, 780] },
    { height: 1320, centers: [80, 440, 840] },
    { height: 844, centers: [54, 332, 628] },
  ]

  for (const { height, centers } of layouts) {
    const firstHidden = revealStart * height - centers[0] + 1
    const lastHidden = -centers[centers.length - 1] - 1
    const visibleAt = (offset: number) => centers.flatMap((_, index) =>
      getLandingStepReveal(offset, height, centers, index).opacity > 0 ? [index] : [],
    )

    assert.deepEqual(visibleAt(firstHidden), [])
    const order: number[] = []
    for (let offset = firstHidden; offset >= lastHidden; offset -= 1) {
      const visible = visibleAt(offset)
      assert.ok(visible.length <= 1, `overlap at ${offset}px in a ${height}px viewport`)
      if (visible.length && order.at(-1) !== visible[0]) order.push(visible[0])
    }
    assert.deepEqual(order, [0, 1, 2])

    const reverseOrder: number[] = []
    for (let offset = lastHidden; offset <= firstHidden; offset += 1) {
      const visible = visibleAt(offset)
      assert.ok(visible.length <= 1, `reverse overlap at ${offset}px in a ${height}px viewport`)
      if (visible.length && reverseOrder.at(-1) !== visible[0]) reverseOrder.push(visible[0])
    }
    assert.deepEqual(reverseOrder, [2, 1, 0])

    centers.forEach((center, index) => {
      const atFocus = revealFocus * height - center
      assert.deepEqual(getLandingStepReveal(atFocus, height, centers, index), { opacity: 1, transform: "scale(1)" })
    })
  }
})
