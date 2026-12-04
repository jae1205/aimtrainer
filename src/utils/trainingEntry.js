import { warmTrainingAudio } from './sounds.js'

export function readTrainingSetup(storage = localStorage) {
  let saved
  try {
    saved = JSON.parse(storage.getItem('userSetup'))
  } catch {
    saved = null
  }
  return {
    dpi: Math.min(32000, Math.max(100, Number(saved?.dpi) || 800)),
    valorantSens: Math.min(10, Math.max(0.01, Number(saved?.valorantSens) || 0.5)),
  }
}

export function isTrainingPointerLocked(doc = document) {
  const root = doc.getElementById('root')
  return !!root && doc.pointerLockElement === root
}

export async function requestTrainingPointerLock(doc = document) {
  // The React root survives navigation and contains the range canvas. Request
  // capture on the launch click while the browser still grants user activation.
  const root = doc.getElementById('root')
  if (!root?.requestPointerLock) return false
  if (isTrainingPointerLocked(doc)) return true

  try {
    const request = root.requestPointerLock({ unadjustedMovement: true })
    warmTrainingAudio()
    await request
    return true
  } catch (error) {
    if (error?.name !== 'NotSupportedError' && error?.name !== 'TypeError') return false
  }

  if (!root.isConnected) return false
  if (isTrainingPointerLocked(doc)) return true
  try {
    const request = root.requestPointerLock()
    warmTrainingAudio()
    await request
    return true
  } catch {
    return false
  }
}

export function releaseTrainingPointerLock(doc = document) {
  if (isTrainingPointerLocked(doc)) doc.exitPointerLock()
}
