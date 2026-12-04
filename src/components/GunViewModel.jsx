/* @refresh reset */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useAnimations } from '@react-three/drei'
import * as THREE from 'three'
import { DEFAULT_WEAPON, getEquippedWeapon, getWeaponSkin } from '../data/weaponSkins'
import { createCylinderMechanism, resetCylinder, triggerCylinder, updateCylinder } from '../utils/revolverMechanics'
import { applyAimPose, createAimPose } from '../utils/aim'
import { createShotMotion, createViewModelLook, disposeShotMotion, stepShotMotion, stepViewModelLook, triggerShotMotion } from '../utils/viewModelMotion'

const MODEL_PATH = DEFAULT_WEAPON.model
const MESH_SCALE = 0.29
const MESH_ROT = new THREE.Euler(0.1, Math.PI * 2.5, 0)
const LOCAL_TILT = new THREE.Euler(-0.04, 0.06, -0.02, 'YXZ')

const _offset = new THREE.Vector3()
const _localEuler = new THREE.Euler(0, 0, 0, 'YXZ')
const _localQuat = new THREE.Quaternion()

export default function GunViewModel({ active = true, animationEnabled = false, shootSignalRef, onReady, aimRef, weaponId }) {
  const groupRef = useRef(null)
  const shotMotionRef = useRef(null)
  const [look] = useState(createViewModelLook)
  const lastShootSignalRef = useRef(shootSignalRef?.current ?? 0)

  const [equippedWeapon] = useState(getEquippedWeapon)
  const weapon = weaponId ? getWeaponSkin(weaponId) : equippedWeapon
  const { scene, animations } = useGLTF(weapon.model)
  const { actions, mixer } = useAnimations(animations, groupRef)
  const aimPose = useMemo(() => createAimPose(scene, animations), [scene, animations])
  const cylinder = useMemo(() => weapon.id === 'revolver'
    ? createCylinderMechanism(scene, animations) : null, [weapon.id, scene, animations])

  // Apply scale/rotation directly to scene on first load
  useEffect(() => {
    if (!scene) return
    scene.scale.setScalar(MESH_SCALE * (weapon.viewScale ?? 1))
    scene.rotation.copy(MESH_ROT)
    scene.traverse((obj) => {
      if (obj.isMesh) obj.frustumCulled = false
    })
    onReady?.()
  }, [scene, weapon.viewScale, onReady])

  // Shot-based modes use the animated rig. Tracking modes keep the authored grip pose.
  useEffect(() => {
    if (!actions) return
    const grip = actions['Armature|Grip']
    const idle = actions['Armature|Idle']
    const shoot = actions['Armature|Shoot']

    Object.values(actions).forEach((action) => action?.stop())
    lastShootSignalRef.current = shootSignalRef?.current ?? 0
    resetCylinder(cylinder)

    if (!animationEnabled) {
      if (grip) {
        grip.reset()
        grip.setLoop(THREE.LoopOnce, 1)
        grip.clampWhenFinished = true
        grip.play()
      }
      return () => grip?.stop()
    }

    if (idle) {
      idle.reset()
      idle.enabled = true
      idle.setEffectiveWeight(1)
      idle.setEffectiveTimeScale(1)
      idle.setLoop(THREE.LoopRepeat, Infinity)
      idle.play()
    }
    const motion = shoot && idle ? createShotMotion(mixer, groupRef.current, shoot, idle) : null
    shotMotionRef.current = motion

    return () => {
      idle?.stop()
      if (motion) disposeShotMotion(motion)
      shotMotionRef.current = null
    }
  }, [actions, animationEnabled, cylinder, mixer, shootSignalRef])

  // Set complementary pose weights before the mixer samples the GLB.
  useFrame((_, delta) => {
    const motion = shotMotionRef.current
    if (!motion) return

    const nextShootSignal = shootSignalRef?.current ?? 0
    const shots = nextShootSignal - lastShootSignalRef.current
    if (shots > 0) {
      lastShootSignalRef.current = nextShootSignal
      triggerShotMotion(motion)
      for (let i = 0; cylinder && i < shots; i++) triggerCylinder(cylinder)
    }
    stepShotMotion(motion, delta)
  }, -1)

  useFrame(({ camera }, delta) => {
    if (!groupRef.current) return

    // Registered after useAnimations' mixer callback, so the retained
    // mechanical phase wins over idle blending without taking over rendering.
    if (animationEnabled) updateCylinder(cylinder, delta * (shotMotionRef.current?.speed ?? 1))
    // Independent Blender-authored parent bone: firing/idle cannot overwrite ADS.
    const aimProgress = aimRef?.current.progress ?? 0
    applyAimPose(aimPose, aimProgress)
    stepViewModelLook(look, camera.quaternion, delta, active)
    const hipWeight = (1 - aimProgress) ** 2
    const horizontal = look.horizontal * hipWeight
    const vertical = look.vertical * hipWeight

    _offset.fromArray(weapon.offset)
    _offset.x += horizontal * 0.028
    _offset.y -= vertical * 0.017 + (weapon.aimDrop ?? 0) * aimProgress
    _offset
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    groupRef.current.position.copy(_offset)

    _localEuler.copy(LOCAL_TILT)
    _localEuler.x -= vertical * 0.028
    _localEuler.y -= horizontal * 0.024
    _localEuler.z -= horizontal * 0.032
    _localQuat.setFromEuler(_localEuler)
    groupRef.current.quaternion.multiplyQuaternions(camera.quaternion, _localQuat)
    groupRef.current.visible = active
  })

  return (
    <group ref={groupRef}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload(MODEL_PATH)
