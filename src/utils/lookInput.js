const DEGREES_PER_COUNT = 0.07
const RADIANS_PER_COUNT = DEGREES_PER_COUNT * Math.PI / 180
const PITCH_LIMIT = 89 * Math.PI / 180

export function getLookRadiansPerCount(sensitivity) {
  return RADIANS_PER_COUNT * sensitivity
}

export function getTurnDistance(dpi, sensitivity) {
  return 360 * 2.54 / (DEGREES_PER_COUNT * dpi * sensitivity)
}

export function applyLookInput(rotation, movementX, movementY, radiansPerCount) {
  rotation.y -= movementX * radiansPerCount
  rotation.x = Math.max(-PITCH_LIMIT, Math.min(
    PITCH_LIMIT,
    rotation.x - movementY * radiansPerCount,
  ))
}
