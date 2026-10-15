import assert from 'node:assert/strict'
import {
  createSmoothTrackingTarget,
  stepSmoothTrackingTarget,
  SMOOTH_TRACKING_ANGLE_LIMIT,
} from '../../src/utils/smoothTrackingTarget.js'

const target = createSmoothTrackingTarget()
assert.equal(target.angle, -SMOOTH_TRACKING_ANGLE_LIMIT)
assert.equal(target.direction, 1)
assert.equal(target.y, 1.25)

stepSmoothTrackingTarget(target, SMOOTH_TRACKING_ANGLE_LIMIT / 0.24)
assert.ok(Math.abs(target.angle) < 1e-9)
assert.ok(Math.abs(target.x) < 1e-9)
assert.ok(Math.abs(target.z + 16) < 1e-9)

stepSmoothTrackingTarget(target, SMOOTH_TRACKING_ANGLE_LIMIT / 0.24)
assert.ok(Math.abs(target.angle - SMOOTH_TRACKING_ANGLE_LIMIT) < 1e-9)
assert.equal(target.direction, -1)

stepSmoothTrackingTarget(target, 1)
assert.ok(target.angle < SMOOTH_TRACKING_ANGLE_LIMIT)
assert.equal(target.direction, -1)

const coarse = createSmoothTrackingTarget()
const fine = createSmoothTrackingTarget()
stepSmoothTrackingTarget(coarse, 20)
for (let i = 0; i < 1200; i++) stepSmoothTrackingTarget(fine, 1 / 60)
assert.ok(Math.abs(coarse.angle - fine.angle) < 1e-8)
assert.ok(Math.abs(coarse.x - fine.x) < 1e-8)
assert.ok(Math.abs(coarse.z - fine.z) < 1e-8)
assert.equal(coarse.direction, fine.direction)
assert.ok(Math.abs(coarse.x) < 8)

console.log({ status: 'PASS', finalAngle: coarse.angle, finalDirection: coarse.direction })
