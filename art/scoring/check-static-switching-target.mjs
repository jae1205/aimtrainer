import assert from 'node:assert/strict'
import { createStaticSwitchingTarget, STATIC_SWITCHING_MIN_SCREEN_GAP, SWITCHING_BOUNDS } from '../../src/utils/switchingTarget.js'

let seed = 205
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 0x100000000
}

const targets = []
for (let i = 0; i < 4; i++) targets.push(createStaticSwitchingTarget(i, targets, null, random))

for (const target of targets) {
  assert.ok(target.x >= SWITCHING_BOUNDS.minX && target.x <= SWITCHING_BOUNDS.maxX)
  assert.ok(target.y >= SWITCHING_BOUNDS.minY && target.y <= SWITCHING_BOUNDS.maxY)
  assert.ok(target.z >= SWITCHING_BOUNDS.minZ && target.z <= SWITCHING_BOUNDS.maxZ)
  assert.deepEqual(Object.keys(target).sort(), ['x', 'y', 'z'], 'static target must have no motion state')
}

const screenGap = (a, b) => Math.hypot(
  a.x / Math.abs(a.z + 3) - b.x / Math.abs(b.z + 3),
  (a.y - 1.25) / Math.abs(a.z + 3) - (b.y - 1.25) / Math.abs(b.z + 3),
)
const checkSpacing = (positions) => {
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      assert.ok(screenGap(positions[i], positions[j]) >= STATIC_SWITCHING_MIN_SCREEN_GAP,
        'targets must stay separated on screen even when their depth differs')
    }
  }
}
checkSpacing(targets)

const respawn = createStaticSwitchingTarget(0, targets.slice(1), targets[0], random)
assert.ok(screenGap(respawn, targets[0]) >= STATIC_SWITCHING_MIN_SCREEN_GAP,
  'destroyed target must not reappear at the same sightline')

for (let round = 0; round < 20000; round++) {
  const index = round % targets.length
  targets[index] = createStaticSwitchingTarget(index, targets.filter((_, i) => i !== index), targets[index], random)
  checkSpacing(targets)
}

const predictable = () => 0.5
const fallbackTargets = []
for (let i = 0; i < 4; i++) fallbackTargets.push(createStaticSwitchingTarget(i, fallbackTargets, null, predictable))
for (let i = 0; i < 20; i++) {
  const index = i % 4
  fallbackTargets[index] = createStaticSwitchingTarget(index, fallbackTargets.filter((_, j) => j !== index), fallbackTargets[index], predictable)
  checkSpacing(fallbackTargets)
}

console.log({ status: 'PASS', targets: targets.length, respawns: 20020 })
