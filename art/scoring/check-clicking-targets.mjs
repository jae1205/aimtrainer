import assert from 'node:assert/strict'
import { CLICKING_BOUNDS, createClickingTarget, stepClickingTarget } from '../../src/utils/clickingTargets.js'

let seed = 14
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}

for (const moving of [false, true]) {
  const targets = []
  for (let i = 0; i < (moving ? 5 : 6); i++) {
    const target = createClickingTarget(moving, targets, null, random)
    assert.ok(target.x >= CLICKING_BOUNDS.minX && target.x <= CLICKING_BOUNDS.maxX)
    assert.ok(target.y >= CLICKING_BOUNDS.minY && target.y <= CLICKING_BOUNDS.maxY)
    assert.ok(targets.every((other) => Math.hypot(target.x - other.x, target.y - other.y) >= 0.58))
    targets.push(target)
  }

  if (moving) {
    const start = { x: targets[0].x, y: targets[0].y }
    for (let frame = 0; frame < 600; frame++) {
      for (const target of targets) stepClickingTarget(target, 1 / 60, random)
    }
    assert.ok(Math.hypot(targets[0].x - start.x, targets[0].y - start.y) > 0.1)
    assert.ok(targets.every((target) =>
      target.x >= CLICKING_BOUNDS.minX && target.x <= CLICKING_BOUNDS.maxX &&
      target.y >= CLICKING_BOUNDS.minY && target.y <= CLICKING_BOUNDS.maxY))
  }
}

console.log({ status: 'PASS' })
