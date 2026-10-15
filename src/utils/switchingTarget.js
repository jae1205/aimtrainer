export const SWITCHING_HITS_TO_KILL = 2
export const SWITCHING_RESPAWN_DELAY = 0.12
export const SWITCHING_BOUNDS = {
  minX: -6.9, maxX: 6.9,
  minY: 0, maxY: 2.2,
  minZ: -17.2, maxZ: -8.4,
}
export const STATIC_SWITCHING_MIN_SCREEN_GAP = 0.22
const PLAYER_EYE_Y = 1.25
const PLAYER_Z = -3
const STATIC_FALLBACK_BEARINGS = [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72]
const STATIC_FALLBACK_HEIGHTS = [0.1, 1.1, 2.1]

function angularX(position) {
  return position.x / (Math.abs(position.z + 3) || 1)
}

function screenGap(a, b) {
  const depthA = Math.abs(a.z - PLAYER_Z)
  const depthB = Math.abs(b.z - PLAYER_Z)
  return Math.hypot(
    a.x / depthA - b.x / depthB,
    (a.y - PLAYER_EYE_Y) / depthA - (b.y - PLAYER_EYE_Y) / depthB,
  )
}

function createSwitchingPosition(index, occupied, previous, random) {
  let x = 0
  let y = 1
  let z = -12
  for (let attempt = 0; attempt < 24; attempt++) {
    x = SWITCHING_BOUNDS.minX + (SWITCHING_BOUNDS.maxX - SWITCHING_BOUNDS.minX) *
      (attempt === 0 && !previous ? (index + 0.3 + random() * 0.4) / 4 : 0.08 + random() * 0.84)
    z = SWITCHING_BOUNDS.minZ + (SWITCHING_BOUNDS.maxZ - SWITCHING_BOUNDS.minZ) *
      (0.1 + random() * 0.8)
    y = SWITCHING_BOUNDS.minY + (SWITCHING_BOUNDS.maxY - SWITCHING_BOUNDS.minY) *
      (0.08 + random() * 0.84)
    const candidate = { x, y, z }
    if (occupied.every((other) => Math.abs(angularX(candidate) - angularX(other)) > 0.18) &&
      (!previous || Math.abs(angularX(candidate) - angularX(previous)) > 0.24)) break
  }
  return { x, y, z }
}

export function createSwitchingTarget(index, occupied = [], previous = null, random = Math.random) {
  const position = createSwitchingPosition(index, occupied, previous, random)
  const direction = random() < 0.5 ? -1 : 1
  return {
    ...position,
    vx: direction * (0.95 + random() * 0.55),
    turnIn: 0.55 + random() * 0.7,
  }
}

export function createStaticSwitchingTarget(index, occupied = [], previous = null, random = Math.random) {
  const clear = (candidate) => occupied.every((other) => screenGap(candidate, other) >= STATIC_SWITCHING_MIN_SCREEN_GAP) &&
    (!previous || screenGap(candidate, previous) >= STATIC_SWITCHING_MIN_SCREEN_GAP)

  for (let attempt = 0; attempt < 64; attempt++) {
    const z = SWITCHING_BOUNDS.minZ + (SWITCHING_BOUNDS.maxZ - SWITCHING_BOUNDS.minZ) * (0.1 + random() * 0.8)
    const depth = Math.abs(z - PLAYER_Z)
    const bearing = attempt === 0 && !previous
      ? -0.525 + index * 0.35 + (random() - 0.5) * 0.12
      : (random() - 0.5) * 1.5
    const candidate = {
      x: bearing * depth,
      y: SWITCHING_BOUNDS.minY + (SWITCHING_BOUNDS.maxY - SWITCHING_BOUNDS.minY) * (0.08 + random() * 0.84),
      z,
    }
    if (Math.abs(candidate.x) <= SWITCHING_BOUNDS.maxX && clear(candidate)) return candidate
  }

  // A finite, widely spaced set of projected positions guarantees a clear
  // sightline even if repeated random samples land near existing targets.
  const fallback = STATIC_FALLBACK_BEARINGS.flatMap((bearing) => STATIC_FALLBACK_HEIGHTS.map((y) => ({
    x: bearing * 6,
    y,
    z: -9,
  })))
  const start = Math.floor(random() * fallback.length)
  for (let i = 0; i < fallback.length; i++) {
    const candidate = fallback[(start + i) % fallback.length]
    if (clear(candidate)) return candidate
  }
  throw new Error('No clear static-switching target position')
}

export function stepSwitchingTarget(target, delta, random = Math.random) {
  target.turnIn -= delta
  if (target.turnIn <= 0) {
    target.vx = (random() < 0.5 ? -1 : 1) * (0.95 + random() * 0.7)
    target.turnIn = 0.45 + random() * 0.85
  }
  target.x += target.vx * delta
  if (target.x < SWITCHING_BOUNDS.minX || target.x > SWITCHING_BOUNDS.maxX) {
    target.x = Math.max(SWITCHING_BOUNDS.minX, Math.min(SWITCHING_BOUNDS.maxX, target.x))
    target.vx *= -1
  }
  return target
}

export function registerSwitchingHit(previousHits, headshot = false) {
  const hits = Math.min(SWITCHING_HITS_TO_KILL, previousHits + (headshot ? 2 : 1))
  return {
    hits,
    health: 1 - hits / SWITCHING_HITS_TO_KILL,
    destroyed: hits === SWITCHING_HITS_TO_KILL,
  }
}
