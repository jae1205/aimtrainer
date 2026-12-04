const REFERENCE_ASPECT = 16 / 9
const HIP_HORIZONTAL_FOV = 103
const HALF_ANGLE_RADIANS = Math.PI / 360
const HIP_FOV_TANGENT = Math.tan(HIP_HORIZONTAL_FOV * HALF_ANGLE_RADIANS) / REFERENCE_ASPECT
const AIM_RESPONSE = 42

export const HIP_FOV = Math.atan(HIP_FOV_TANGENT) / HALF_ANGLE_RADIANS
export const AIM_MAGNIFICATION = 1.25
export const AIM_FOV = Math.atan(HIP_FOV_TANGENT / AIM_MAGNIFICATION) / HALF_ANGLE_RADIANS

export function createAimState() {
  return { active: false, buttonDown: false, progress: 0, velocity: 0 }
}

export function stepAim(state, delta) {
  // Keep the current position and velocity when an ADS toggle changes direction.
  const target = state.active ? 1 : 0
  const dt = Math.min(Math.max(delta, 0), .05)
  const displacement = state.progress - target
  const impulse = state.velocity + AIM_RESPONSE * displacement
  const decay = Math.exp(-AIM_RESPONSE * dt)
  state.progress = Math.max(0, Math.min(1, target + (displacement + impulse * dt) * decay))
  state.velocity = (state.velocity - AIM_RESPONSE * impulse * dt) * decay
  if (Math.abs(state.progress - target) < .0001 && Math.abs(state.velocity) < .001) {
    state.progress = target
    state.velocity = 0
  }
  return state.progress
}

export function getAimFov(progress) {
  if (progress <= 0) return HIP_FOV
  if (progress >= 1) return AIM_FOV
  return Math.atan(HIP_FOV_TANGENT * getAimSensitivityScale(progress)) / HALF_ANGLE_RADIANS
}

export function getAimSensitivityScale(progress) {
  const amount = Math.max(0, Math.min(1, progress))
  return 1 / (1 + (AIM_MAGNIFICATION - 1) * amount)
}

export function bindAimInput({ target, doc, canvas, state, isActive }) {
  const ownsLock = () => doc.pointerLockElement === canvas || !!doc.pointerLockElement?.contains(canvas)
  const reset = () => {
    state.active = false
    state.buttonDown = false
  }
  const down = event => {
    if (event.button !== 2 || !isActive() || !ownsLock() || doc.hidden) return
    event.preventDefault()
    if (state.buttonDown) return
    state.buttonDown = true
    state.active = !state.active
  }
  const up = event => { if (event.button === 2) state.buttonDown = false }
  const lock = () => { if (!ownsLock()) reset() }
  const visibility = () => { if (doc.hidden) reset() }
  const menu = event => {
    if (ownsLock() || canvas === event.target || canvas.contains(event.target)) event.preventDefault()
  }
  const bindings = [[target, 'mousedown', down], [target, 'mouseup', up],
    [target, 'blur', reset],
    [doc, 'pointerlockchange', lock], [doc, 'visibilitychange', visibility],
    [target, 'contextmenu', menu]]
  for (const [source, name, handler] of bindings) source.addEventListener(name, handler)
  return () => {
    reset()
    for (const [source, name, handler] of bindings) source.removeEventListener(name, handler)
  }
}

export function createAimPose(scene, animations) {
  const bone = scene.getObjectByName('AimControl')
  const clip = animations.find(animation => animation.name === 'Armature|Aim')
  if (!bone || !clip) return null
  const curves = ['position', 'quaternion', 'scale'].map(property => ({
    property,
    curve: clip.tracks.find(track => track.name === `AimControl.${property}`)?.createInterpolant(),
  })).filter(entry => entry.curve)
  return { bone, curves, duration: clip.duration }
}

export function applyAimPose(pose, progress) {
  if (!pose) return
  for (const { property, curve } of pose.curves) {
    pose.bone[property].fromArray(curve.evaluate(Math.max(0, Math.min(1, progress)) * pose.duration))
  }
  pose.bone.quaternion.normalize()
}
