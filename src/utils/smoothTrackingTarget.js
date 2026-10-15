export const SMOOTH_TRACKING_ANGLE_LIMIT = Math.PI * 0.18
const SMOOTH_TRACKING_ANGULAR_SPEED = 0.24
const SMOOTH_TRACKING_RADIUS = 13
const SMOOTH_TRACKING_ORIGIN_Z = -3
const SMOOTH_TRACKING_HEIGHT = 1.25

function positionOnArc(target) {
  target.x = Math.sin(target.angle) * SMOOTH_TRACKING_RADIUS
  target.y = SMOOTH_TRACKING_HEIGHT
  target.z = SMOOTH_TRACKING_ORIGIN_Z - Math.cos(target.angle) * SMOOTH_TRACKING_RADIUS
  return target
}

export function createSmoothTrackingTarget() {
  return positionOnArc({ angle: -SMOOTH_TRACKING_ANGLE_LIMIT, direction: 1 })
}

export function stepSmoothTrackingTarget(target, delta) {
  const width = SMOOTH_TRACKING_ANGLE_LIMIT * 2
  const offset = target.angle + SMOOTH_TRACKING_ANGLE_LIMIT
  const travel = (target.direction > 0 ? offset : width * 2 - offset) + SMOOTH_TRACKING_ANGULAR_SPEED * delta
  const phase = ((travel % (width * 2)) + width * 2) % (width * 2)
  target.angle = -SMOOTH_TRACKING_ANGLE_LIMIT + (phase <= width ? phase : width * 2 - phase)
  target.direction = phase < width - 1e-10 ? 1 : -1
  return positionOnArc(target)
}
