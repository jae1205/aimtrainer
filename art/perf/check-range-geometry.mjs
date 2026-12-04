import assert from 'node:assert/strict'
import React from 'react'
import { act } from 'react'
import { createServer } from 'vite'
import { createRoot, extend } from '@react-three/fiber'
import * as THREE from 'three'
import { CLICKING_WINDOW, CLICKING_BOUNDS } from '../../src/utils/clickingTargets.js'
import { SWITCHING_BOUNDS } from '../../src/utils/switchingTarget.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
globalThis.document = {
  createElement() {
    return { getContext: () => ({
      createImageData: (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }),
      putImageData() {}, fillRect() {}, fillText() {},
    }) }
  },
}
extend(THREE)

const vite = await createServer({
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
})
const { default: RangeArchitecture, TARGET_WINDOW } = await vite.ssrLoadModule('/src/components/RangeArchitecture.jsx')
const { default: RangeStaticBatch } = await vite.ssrLoadModule('/src/components/RangeStaticBatch.jsx')
const { default: RangeAntialiasing } = await vite.ssrLoadModule('/src/components/RangeAntialiasing.jsx')
const modes = [
  ['skeet', { opening: TARGET_WINDOW }],
  ['gridshot', { opening: TARGET_WINDOW }],
  ['tracking', { opening: TARGET_WINDOW }],
  ['smoothTracking', { switching: true, subtitle: 'SMOOTH TRACKING' }],
  ['switching', { switching: true, subtitle: 'SWITCHING BAY' }],
  ['staticSwitching', { switching: true, subtitle: 'STATIC SWITCHING', paneledEndWall: true }],
  ['dynamicClicking', { wide: true, opening: CLICKING_WINDOW }],
  ['staticClicking', { wide: true, opening: CLICKING_WINDOW }],
]
const eye = new THREE.Vector3(0, 1.25, -3)
const direction = new THREE.Vector3()
const ray = new THREE.Raycaster(eye, direction, .05, 32)
const rotation = new THREE.Euler(0, 0, 0, 'YXZ')
const normalA = new THREE.Vector3()
const normalB = new THREE.Vector3()

function visible(object) {
  return object.visible && (!object.parent || visible(object.parent))
}

function assertMirroredLighting(scene, mode) {
  const rig = scene.getObjectByName('range-lighting')
  assert.ok(rig, `${mode}: range lighting group is present`)
  const lights = []
  rig.traverse(object => { if (object.isLight) lights.push(object) })
  const hemispheres = lights.filter(light => light.isHemisphereLight)
  const fills = lights.filter(light => light.isDirectionalLight)
  const spots = lights.filter(light => light.isSpotLight)
  assert.equal(lights.length, 4, `${mode}: use only the shared lighting rig`)
  assert.equal(hemispheres.length, 1, `${mode}: one uniform hemisphere light`)
  assert.equal(fills.length, 1, `${mode}: one directional fill`)
  assert.equal(spots.length, 2, `${mode}: two symmetrical ceiling lights`)
  const worldPosition = object => object.getWorldPosition(new THREE.Vector3())
  assert.equal(worldPosition(hemispheres[0]).x, 0, `${mode}: hemisphere light is centered`)
  assert.equal(worldPosition(fills[0]).x, 0, `${mode}: directional fill is centered`)
  assert.equal(worldPosition(fills[0].target).x, 0, `${mode}: directional fill aims along the center line`)

  const [left, right] = spots.sort((a, b) => worldPosition(a).x - worldPosition(b).x)
  const leftPosition = worldPosition(left)
  const rightPosition = worldPosition(right)
  assert.ok(leftPosition.x < 0 && rightPosition.x > 0, `${mode}: one spot per side`)
  assert.ok(leftPosition.clone().multiply(new THREE.Vector3(-1, 1, 1)).distanceTo(rightPosition) < 1e-6,
    `${mode}: mirrored spot positions`)
  const leftTarget = worldPosition(left.target)
  const rightTarget = worldPosition(right.target)
  assert.ok(leftTarget.y < leftPosition.y && rightTarget.y < rightPosition.y,
    `${mode}: ceiling lights point down into the room`)
  assert.ok(leftTarget.clone().multiply(new THREE.Vector3(-1, 1, 1)).distanceTo(rightTarget) < 1e-6,
    `${mode}: mirrored spot targets`)
  for (const setting of ['intensity', 'angle', 'penumbra', 'distance', 'decay']) {
    assert.equal(left[setting], right[setting], `${mode}: matching spot ${setting}`)
  }
  assert.ok(left.color.equals(right.color), `${mode}: matching spot color`)
  assert.ok(!lights.some(light => light.castShadow), `${mode}: no extra shadow render passes`)
}

function assertStaticSwitchingWall(scene, mode, meshes) {
  const wall = scene.getObjectByName('paneled-end-wall')
  assert.equal(Boolean(wall), mode === 'staticSwitching', `${mode}: paneled wall is exclusive to static switching`)
  if (!wall) return

  const { minX, maxX, minY, maxY, minZ, maxZ } = SWITCHING_BOUNDS
  assert.ok(new THREE.Box3().setFromObject(wall).max.z < minZ, 'The whole wall sits behind the target volume')
  const middleY = (minY + maxY) / 2
  const ys = [minY, middleY, maxY]
  for (const x of [minX, 0, maxX]) for (const y of ys) for (const z of [minZ, (minZ + maxZ) / 2, maxZ]) {
    direction.set(x, y, z).sub(eye)
    const targetDistance = direction.length()
    ray.ray.direction.copy(direction).normalize()
    const [firstHit] = ray.intersectObjects(meshes, false)
    assert.ok(firstHit?.distance > targetDistance, `staticSwitching: target at (${x}, ${y}, ${z}) has a clear sightline`)
    // Near edge rays continue into side walls or the floor. The central
    // ray and the full far target plane project onto the end wall.
    if ((x === 0 && y === middleY) || z === minZ) {
      const [wallHit] = ray.intersectObject(wall, true)
      assert.ok(wallHit?.distance > targetDistance, `staticSwitching: the end wall backs target at (${x}, ${y}, ${z})`)
    }
  }
}

try {
  for (const [mode, props] of modes) {
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(75, 16 / 9, .05, 32)
    const gl = {
      render() {}, setSize() {}, setPixelRatio() {}, getPixelRatio: () => 1,
      getSize: (target) => target.set(1280, 720),
      getContext: () => ({ getContextAttributes: () => ({ antialias: !props.wide }), getParameter: () => props.wide ? 0 : 4 }),
    }
    const root = createRoot({}).configure({ gl, scene, camera, frameloop: 'never', size: { width: 1280, height: 720 } })
    let store
    await act(async () => {
      store = root.render(React.createElement(React.Fragment, null,
        React.createElement(RangeArchitecture, props),
        React.createElement(RangeStaticBatch),
        React.createElement(RangeAntialiasing),
      ))
    })
    // Use R3F's real subscriptions for instancing and batching. The test renderer
    // does not emulate a GPU, so the fallback pass setup is checked without draw calls.
    const state = store.getState()
    for (let frame = 0; frame < 5; frame++) {
      for (const { ref, priority } of state.internal.subscribers) {
        if (priority < 1) ref.current(state, 1 / 60)
      }
    }
    assert.ok(scene.getObjectByName('range-static-batches').children.length > 0, 'Architecture should be batched')
    assert.equal(state.internal.subscribers.some(({ priority }) => priority === 1), !!props.wide, 'Only fallback owns the render step')
    scene.updateMatrixWorld(true)
    assertMirroredLighting(scene, mode)
    const meshes = []
    scene.traverse(object => { if (object.isMesh && visible(object)) meshes.push(object) })
    assertStaticSwitchingWall(scene, mode, meshes)
    let samples = 0
    for (let yaw = -178; yaw <= 179; yaw += 3.7) {
      for (let pitch = -76; pitch <= 77; pitch += 4.7) {
        rotation.set(THREE.MathUtils.degToRad(pitch), THREE.MathUtils.degToRad(yaw), 0)
        ray.ray.direction.set(0, 0, -1).applyEuler(rotation)
        const hits = ray.intersectObjects(meshes, false)
        assert.ok(hits.length, `${mode}: visible gap at yaw ${yaw}, pitch ${pitch}`)
        const first = hits[0]
        const near = hits.find(hit => hit.object !== first.object)
        if (near && near.distance - first.distance < .0002) {
          normalA.copy(first.face.normal).transformDirection(first.object.matrixWorld)
          normalB.copy(near.face.normal).transformDirection(near.object.matrixWorld)
          assert.ok(Math.abs(normalA.dot(normalB)) < .999, `${mode}: overlapping visible faces at yaw ${yaw}, pitch ${pitch}`)
        }
        samples++
      }
    }
    if (props.opening) {
      const { opening } = props
      const left = props.wide ? CLICKING_BOUNDS.minX : -2.35
      const right = props.wide ? CLICKING_BOUNDS.maxX : 2.35
      const bottom = props.wide ? CLICKING_BOUNDS.minY : -.08
      const top = props.wide ? CLICKING_BOUNDS.maxY : 2.56
      for (const x of [left, 0, right]) for (const y of [bottom, 1.25, top]) {
        direction.set(x, y, opening.targetZ).sub(eye)
        const targetDistance = direction.length()
        ray.ray.direction.copy(direction).normalize()
        const [firstHit] = ray.intersectObjects(meshes, false)
        assert.ok(firstHit.distance > targetDistance, `${mode}: portal masks a legal target`)
      }
      for (const side of [-1, 1]) {
        direction.set(side * (opening.width / 2 + .45), opening.centerY, opening.targetZ).sub(eye)
        const targetDistance = direction.length()
        ray.ray.direction.copy(direction).normalize()
        const [firstHit] = ray.intersectObjects(meshes, false)
        assert.ok(firstHit.distance < targetDistance, `${mode}: portal does not mask a target behind the side wall`)
      }
    }
    console.log(mode, `PASS (${samples} camera directions, mirrored lights, ${props.wide ? 'FXAA installed' : 'native AA selected'})`)
    await act(async () => root.unmount())
  }
} finally {
  await vite.close()
}
