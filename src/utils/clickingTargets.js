import { createTrackingTarget, stepTrackingTarget } from './trackingTarget.js'

export const CLICKING_WINDOW = { width: 9.6, height: 4.25, centerY: 1.2, targetZ: -12.34 }
export const CLICKING_BOUNDS = { minX: -4.48, maxX: 4.48, minY: -0.68, maxY: 3.08 }
const FALLBACK_CELLS = [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].flatMap((x) =>
  [-0.4, 0.6, 1.6, 2.6].map((y) => ({ x, y })),
)

export function createClickingTarget(moving, occupied = [], previous = null, random = Math.random) {
  let target
  for (let attempt = 0; attempt < 32; attempt++) {
    target = moving
      ? {
          ...createTrackingTarget(CLICKING_BOUNDS, random),
          x: CLICKING_BOUNDS.minX + (0.08 + random() * 0.84) * (CLICKING_BOUNDS.maxX - CLICKING_BOUNDS.minX),
          y: CLICKING_BOUNDS.minY + (0.08 + random() * 0.84) * (CLICKING_BOUNDS.maxY - CLICKING_BOUNDS.minY),
        }
      : {
          x: CLICKING_BOUNDS.minX + random() * (CLICKING_BOUNDS.maxX - CLICKING_BOUNDS.minX),
          y: CLICKING_BOUNDS.minY + random() * (CLICKING_BOUNDS.maxY - CLICKING_BOUNDS.minY),
        }
    const apart = occupied.every((other) => Math.hypot(target.x - other.x, target.y - other.y) >= 0.58)
    const awayFromPrevious = !previous || Math.hypot(target.x - previous.x, target.y - previous.y) >= 0.7
    if (apart && awayFromPrevious) return target
  }
  const start = Math.floor(random() * FALLBACK_CELLS.length)
  for (let i = 0; i < FALLBACK_CELLS.length; i++) {
    const cell = FALLBACK_CELLS[(start + i) % FALLBACK_CELLS.length]
    if (occupied.every((other) => Math.hypot(cell.x - other.x, cell.y - other.y) >= 0.58) &&
      (!previous || Math.hypot(cell.x - previous.x, cell.y - previous.y) >= 0.7)) {
      target.x = cell.x
      target.y = cell.y
      break
    }
  }
  return target
}

export function stepClickingTarget(target, delta, random = Math.random) {
  return stepTrackingTarget(target, delta, CLICKING_BOUNDS, random)
}
