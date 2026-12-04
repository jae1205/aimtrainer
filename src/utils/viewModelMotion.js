import { AnimationClip, LoopOnce, MathUtils, Quaternion } from 'three'

const LOOK_SPEED_AT_LIMIT = 7.5
const LOOK_DAMPING = 24
const SHOT_CROSSFADE = 0.035
const SHOT_RECOVERY = 0.09
const SHOT_VISUAL_DURATION = 0.36

export function createViewModelLook() {
  return {
    ready: false,
    previous: new Quaternion(),
    change: new Quaternion(),
    horizontal: 0,
    vertical: 0,
  }
}

export function stepViewModelLook(look, orientation, delta, active) {
  if (!active || !look.ready) {
    look.ready = active
    look.previous.copy(orientation)
    look.horizontal = look.vertical = 0
    return
  }
  if (delta <= 0) return

  const change = look.change.copy(look.previous).invert().multiply(orientation)
  look.previous.copy(orientation)
  // A small-angle approximation is enough here because fast flicks saturate.
  const scale = (change.w < 0 ? -2 : 2) / (delta * LOOK_SPEED_AT_LIMIT)
  const horizontal = MathUtils.clamp(change.y * scale, -1, 1)
  const vertical = MathUtils.clamp(change.x * scale, -1, 1)
  look.horizontal = MathUtils.damp(look.horizontal, horizontal, LOOK_DAMPING, delta)
  look.vertical = MathUtils.damp(look.vertical, vertical, LOOK_DAMPING, delta)
}

export function createShotMotion(mixer, root, primary, idle) {
  const clip = primary.getClip()
  // Two actions can overlap briefly while sharing the asset's original tracks.
  const repeatClip = new AnimationClip(`${clip.name}|Repeat`, clip.duration, clip.tracks)
  const speed = MathUtils.clamp(clip.duration / SHOT_VISUAL_DURATION, 1, 1.45)
  return {
    mixer, root, primary, idle, repeatClip, speed,
    repeat: mixer.clipAction(repeatClip, root),
    duration: clip.duration / speed,
    current: null, previous: null, previousWeight: 0, elapsed: 0,
  }
}

export function triggerShotMotion(motion) {
  motion.previous?.stop()
  motion.previous = motion.current
  motion.previousWeight = motion.previous?.getEffectiveWeight() ?? 0
  motion.current = motion.current === motion.primary ? motion.repeat : motion.primary
  motion.elapsed = 0
  const action = motion.current
  action.reset()
  action.setEffectiveTimeScale(motion.speed)
  action.setLoop(LoopOnce, 1)
  action.clampWhenFinished = true
  action.play()
}

export function stepShotMotion(motion, delta) {
  if (!motion.current) return

  motion.elapsed += Math.max(0, delta)
  const blend = MathUtils.smoothstep(motion.elapsed, 0, SHOT_CROSSFADE)
  const recovery = 1 - MathUtils.smoothstep(motion.elapsed, motion.duration - SHOT_RECOVERY, motion.duration)
  const currentWeight = recovery * (motion.previous ? blend : 1)
  const previousWeight = motion.previousWeight * (1 - blend)
  motion.current.setEffectiveWeight(currentWeight)
  motion.previous?.setEffectiveWeight(previousWeight)
  motion.idle.setEffectiveWeight(1 - currentWeight - previousWeight)

  if (motion.previous && blend === 1) {
    motion.previous.stop()
    motion.previous = null
    motion.previousWeight = 0
  }
  if (recovery === 0) {
    motion.current.stop()
    motion.current = null
  }
}

export function disposeShotMotion(motion) {
  motion.primary.stop()
  motion.mixer.uncacheAction(motion.repeatClip, motion.root)
}
