let audioCtx = null
let masterGain = null
let resuming = null

const TRACKING_BEEP_DURATION = 0.06
const TRACKING_PITCH_STEPS = 20
const trackingBuffers = new Map()

// Master volume: 0.0 ~ 1.0, persisted in localStorage
let masterVolume = (() => {
  try {
    const saved = parseFloat(globalThis.localStorage?.getItem('soundVolume'))
    if (Number.isFinite(saved)) return Math.max(0, Math.min(1, saved))
  } catch {}
  return 0.7
})()

export function setSoundVolume(v) {
  if (!Number.isFinite(v)) return
  masterVolume = Math.max(0, Math.min(1, v))
  if (masterGain) masterGain.gain.value = masterVolume
}

export function getSoundVolume() {
  return masterVolume
}

function getContext() {
  if (!audioCtx || audioCtx.state === 'closed') {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return null
    const ctx = new AudioContext()
    const gain = ctx.createGain()
    gain.gain.value = masterVolume
    gain.connect(ctx.destination)
    audioCtx = ctx
    masterGain = gain
    trackingBuffers.clear()
  }
  const ctx = audioCtx
  if (ctx.state !== 'running' && resuming !== ctx) {
    resuming = ctx
    try {
      Promise.resolve(ctx.resume()).catch(() => {}).finally(() => {
        if (resuming === ctx) resuming = null
      })
    } catch {
      resuming = null
    }
  }
  return ctx
}

function trackingBuffer(ctx, step) {
  const cached = trackingBuffers.get(step)
  if (cached) return cached

  const samples = Math.ceil(ctx.sampleRate * TRACKING_BEEP_DURATION)
  const buffer = ctx.createBuffer(1, samples, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  const frequency = 700 + step * 900 / TRACKING_PITCH_STEPS
  const phaseStep = 2 * Math.PI * frequency / ctx.sampleRate
  const fade = (0.001 / 0.2) ** (1 / (samples - 1))
  let amplitude = 0.2
  for (let i = 0; i < samples; i++) {
    data[i] = Math.sin(i * phaseStep) * amplitude
    amplitude *= fade
  }
  trackingBuffers.set(step, buffer)
  return buffer
}

export function warmTrainingAudio() {
  try {
    const ctx = getContext()
    if (!ctx) return
    trackingBuffer(ctx, TRACKING_PITCH_STEPS / 2)
    trackingBuffer(ctx, TRACKING_PITCH_STEPS)
  } catch {}
}

export function playTrackingBeep(damagePct) {
  if (masterVolume === 0) return
  try {
    const ctx = getContext()
    // A suspended context must not queue a burst of old hits while awaiting a gesture.
    if (ctx?.state !== 'running') return
    const fraction = Number.isFinite(damagePct) ? Math.max(0, Math.min(1, damagePct)) : 0
    const step = Math.round(fraction * TRACKING_PITCH_STEPS)
    const source = ctx.createBufferSource()
    source.buffer = trackingBuffer(ctx, step)
    source.connect(masterGain)
    source.onended = () => {
      source.onended = null
      source.disconnect()
    }
    source.start()
  } catch {}
}

function playEffect(render) {
  if (masterVolume === 0) return
  try {
    const ctx = getContext()
    if (ctx?.state === 'running') render(ctx, ctx.currentTime)
  } catch {}
}

function playTone(ctx, start, { from, to, amplitude, duration, sweep = duration, tail = 0, type = 'sine' }) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, start + sweep)
  gain.gain.setValueAtTime(amplitude, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  osc.connect(gain)
  gain.connect(masterGain)
  osc.onended = () => {
    osc.onended = null
    osc.disconnect()
    gain.disconnect()
  }
  osc.start(start)
  osc.stop(start + duration + tail)
}

export function playHit() {
  playEffect((ctx, now) => {
    playTone(ctx, now, { from: 1400, to: 700, amplitude: 0.45, duration: 0.055 })
    playTone(ctx, now, { from: 2800, to: 1400, amplitude: 0.15, duration: 0.04, type: 'triangle' })
  })
}

export function playMiss() {
  playEffect((ctx, now) => playTone(ctx, now, { from: 260, to: 90, amplitude: 0.22, duration: 0.14 }))
}

export function playConfirm() {
  playEffect((ctx, now) => playTone(ctx, now, { from: 480, to: 780, amplitude: 0.3, duration: 0.1, sweep: 0.08 }))
}

export function playComplete() {
  playEffect((ctx, now) => {
    playTone(ctx, now, { from: 660, amplitude: 0.35, duration: 0.1, tail: 0.02 })
    playTone(ctx, now + 0.11, { from: 880, amplitude: 0.35, duration: 0.1, tail: 0.02 })
  })
}
