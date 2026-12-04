import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { bindAimInput, getAimFov, HIP_FOV, stepAim } from '../utils/aim'

export default function AimController({ active, aimRef }) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const invalidate = useThree((state) => state.invalidate)
  const activeRef = useRef(active)
  activeRef.current = active

  useEffect(() => bindAimInput({
    target: window, doc: document, canvas,
    state: aimRef.current, isActive: () => activeRef.current,
  }), [canvas, aimRef])

  useEffect(() => {
    if (active) return

    const aim = aimRef.current
    aim.active = false
    aim.buttonDown = false
    aim.progress = 0
    aim.velocity = 0
    if (camera.fov === HIP_FOV) return
    camera.fov = HIP_FOV
    camera.updateProjectionMatrix()
    invalidate()
  }, [active, aimRef, camera, invalidate])

  useEffect(() => () => {
    camera.fov = HIP_FOV
    camera.updateProjectionMatrix()
  }, [camera])

  useFrame((_, delta) => {
    const aim = aimRef.current
    if (!activeRef.current) aim.active = false
    const fov = getAimFov(stepAim(aim, delta))
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }, -2)
  return null
}
