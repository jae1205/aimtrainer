import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Block, CurvedShell, Plaque, RangeSurfaces, Strip, Surface } from './RangeDetails'

const FLOOR = -2
const CEILING = 4.5
const REAR = 0.65
const WALL_HEIGHT = CEILING - FLOOR
const WALL_CENTER = (CEILING + FLOOR) / 2
export const TARGET_WINDOW = { width: 5.2, height: 3.1, centerY: 1.25, targetZ: -12.34 }
const PALETTE = {
  concrete: '#646761',
  liner: '#505952',
  steel: '#646e67',
  darkSteel: '#303934',
  paint: '#786546',
  light: '#aaa38f',
}
const SHELL_COLORS = { ceiling: '#414843', wall: PALETTE.concrete, floor: '#404744' }

function RangeLighting({ fixtureX, bayZ }) {
  const lamps = useMemo(() => [-1, 1].map(side => {
    const target = new THREE.Object3D()
    target.position.set(side * fixtureX * 0.65, FLOOR, bayZ)
    return { side, target }
  }), [fixtureX, bayZ])

  return (
    <group name="range-lighting">
      <hemisphereLight args={['#e2e7e3', '#5c5548', 1.22]} />
      <directionalLight position={[0, 5.4, 1]} intensity={0.65} color="#e8ece8" />
      {lamps.map(({ side, target }) => (
        <group key={side}>
          <primitive object={target} />
          {/* Aim the soft cones below the fixtures so they cannot overlight the ceiling. */}
          <spotLight position={[side * fixtureX, CEILING - 0.26, bayZ]} target={target}
            intensity={16} color="#eee6d6" distance={11} angle={0.96} penumbra={0.9} />
        </group>
      ))}
    </group>
  )
}

function roundedRectangle(path, left, bottom, right, top, radius) {
  path.moveTo(left + radius, bottom)
  path.lineTo(right - radius, bottom)
  if (radius) path.quadraticCurveTo(right, bottom, right, bottom + radius)
  path.lineTo(right, top - radius)
  if (radius) path.quadraticCurveTo(right, top, right - radius, top)
  path.lineTo(left + radius, top)
  if (radius) path.quadraticCurveTo(left, top, left, top - radius)
  path.lineTo(left, bottom + radius)
  if (radius) path.quadraticCurveTo(left, bottom, left + radius, bottom)
  path.closePath()
}

function apertureShape(width, minY, maxY, opening, margin = 0, outerRadius = 0) {
  const shape = new THREE.Shape()
  roundedRectangle(shape, -width / 2, minY, width / 2, maxY, outerRadius)
  const half = opening.width / 2 + margin
  const low = opening.centerY - opening.height / 2 - margin
  const high = opening.centerY + opening.height / 2 + margin
  const hole = new THREE.Path()
  roundedRectangle(hole, -half, low, half, high, 0.19 + margin)
  shape.holes.push(hole)
  return shape
}

function TargetPortal({ halfWidth, frontZ, opening, wide }) {
  const { width, height, centerY } = opening
  const { wall, frame } = useMemo(() => {
    // The wall has a slightly bigger cut-out than the collar. The collar
    // overlaps it in depth, with no coincident reveals or corner faces.
    const wall = new THREE.ShapeGeometry(apertureShape(halfWidth * 2, FLOOR, CEILING, opening, 0.14), 6)
    const frame = new THREE.ExtrudeGeometry(
      apertureShape(width + 0.52, centerY - height / 2 - 0.26, centerY + height / 2 + 0.26, opening, 0, 0.35),
      { depth: 0.25, bevelEnabled: true, bevelSize: 0.033, bevelThickness: 0.033, bevelSegments: 3, curveSegments: 6 },
    )
    return { wall, frame }
  }, [halfWidth, opening, width, height, centerY])

  useEffect(() => () => { wall.dispose(); frame.dispose() }, [wall, frame])

  const top = centerY + height / 2
  return (
    <>
      <mesh geometry={wall} position={[0, 0, frontZ - 0.025]}>
        <meshStandardMaterial color={PALETTE.concrete} roughness={0.96} />
      </mesh>
      <mesh geometry={frame} position={[0, 0, frontZ - 0.165]}>
        <meshStandardMaterial color={PALETTE.steel} roughness={0.76} metalness={0.18} />
      </mesh>
      <Block position={[0, top + 0.54, frontZ + 0.055]} size={[2.62, 0.38, 0.21]} color={PALETTE.darkSteel} radius={0.07} />
      <Plaque position={[0, top + 0.54, frontZ + 0.168]} width={2.3} height={0.22}
        title={wide ? 'CLICKING BAY' : 'PRECISION BAY'} background={PALETTE.darkSteel} />
      {!wide && [-1, 1].map(side => (
        <Block key={side} position={[side * 4.43, WALL_CENTER, frontZ + 0.045]}
          size={[2.16, 4.14, 0.25]} color={PALETTE.liner} radius={0.095} />
      ))}
    </>
  )
}

function PaneledEndWall({ halfWidth, frontZ }) {
  const panelCount = 5
  const wallSpan = halfWidth * 2 - 2.08
  const panelSpan = wallSpan / panelCount

  return (
    <group name="paneled-end-wall">
      <Surface position={[0, WALL_CENTER, frontZ]} size={[halfWidth * 2, WALL_HEIGHT]}
        color="#474f49" />
      <Block position={[0, -1.45, frontZ + 0.09]} size={[wallSpan, 0.86, 0.25]}
        color={PALETTE.darkSteel} radius={0.07} />
      {Array.from({ length: panelCount }, (_, index) => (
        // Shallow bevels and real gaps give the wall depth without adding high-contrast lines behind the targets.
        <Block key={index} position={[(index - (panelCount - 1) / 2) * panelSpan, 1.06, frontZ + 0.078]}
          size={[panelSpan - 0.09, 3.94, 0.23]} color={PALETTE.liner} roughness={0.94}
          metalness={0.02} radius={0.095} />
      ))}
      <Block position={[0, 3.43, frontZ + 0.08]} size={[wallSpan, 0.53, 0.27]}
        color={PALETTE.darkSteel} radius={0.07} />
    </group>
  )
}

function RangeArchitecture({ opening, wide = false, switching = false, paneledEndWall = false, subtitle }) {
  const halfWidth = switching ? 8.5 : 6
  const frontZ = opening ? opening.targetZ + 0.34 : -19.55
  const rearStop = opening ? opening.targetZ - 0.88 : frontZ
  const depth = REAR - rearStop
  const midZ = (REAR + rearStop) / 2
  const bays = switching ? [-16.8, -12.8, -8.8, -4.8, -0.8] : [-10.7, -7.5, -4.3, -1.1]
  const fixtureX = halfWidth * 0.52
  const hasPortal = Boolean(opening)

  return (
    <RangeSurfaces>
      <RangeLighting fixtureX={fixtureX} bayZ={bays[1]} />
      <group name="range-interior">
        <CurvedShell halfWidth={halfWidth} floor={FLOOR} ceiling={CEILING} front={rearStop} rear={REAR} colors={SHELL_COLORS} />
        <Surface position={[0, WALL_CENTER, REAR]} rotation={[0, Math.PI, 0]} size={[halfWidth * 2, WALL_HEIGHT]}
          color={PALETTE.concrete} />
        {paneledEndWall
          ? <PaneledEndWall halfWidth={halfWidth} frontZ={rearStop} />
          : <mesh position={[0, WALL_CENTER, rearStop]}>
              <planeGeometry args={[halfWidth * 2, WALL_HEIGHT]} />
              <meshBasicMaterial color={switching ? '#313c36' : '#2e3a34'} toneMapped={false} />
            </mesh>}
        {[-1, 1].map(side => (
          <group key={side}>
            <Block position={[side * (halfWidth - 1.35), FLOOR + 0.008, midZ]} size={[0.075, 0.038, depth - 0.64]}
              color={PALETTE.paint} roughness={0.94} metalness={0} />
            {bays.map(z => (
              <group key={z}>
                <Block position={[side * (halfWidth - 0.06), 1.05, z]}
                  size={[0.28, 3.34, switching ? 3.65 : 2.87]} color={PALETTE.liner} radius={0.11} />
                <Block position={[side * fixtureX, CEILING - 0.075, z]}
                  size={[0.45, 0.19, switching ? 3.35 : 2.60]} color={PALETTE.darkSteel} radius={0.055} />
                <Strip position={[side * fixtureX, CEILING - 0.18, z]}
                  size={[0.23, 0.05, switching ? 3.13 : 2.38]} color={PALETTE.light} />
              </group>
            ))}
          </group>
        ))}
        <Block position={[2.05, 0.26, REAR - 0.11]} size={[1.45, 4.46, 0.23]} color={PALETTE.darkSteel} radius={0.07} />
        <Block position={[2.05, 0.29, REAR - 0.247]} size={[1.29, 4.25, 0.08]} color={PALETTE.steel} />
        <Plaque position={[2.05, 2.75, REAR - 0.026]} rotation={[0, Math.PI, 0]} width={0.95} height={0.24}
          title="EXIT" background={PALETTE.darkSteel} />
      </group>
      <group name="range-front">
        {hasPortal ? <TargetPortal halfWidth={halfWidth} frontZ={frontZ} opening={opening} wide={wide} /> : <>
          <Block position={[0, CEILING - 0.55, frontZ + 0.10]} size={[3.7, 0.43, 0.24]}
            color={PALETTE.darkSteel} radius={0.085} />
          <Plaque position={[0, CEILING - 0.55, frontZ + 0.228]} width={3.20} height={0.27}
            title={subtitle} background={PALETTE.darkSteel} />
          {[-1, 1].map(side => (
            <Block key={side} position={[side * 8.1, WALL_CENTER, frontZ + 0.10]}
              size={[0.46, 4.23, 0.27]} color={PALETTE.steel} radius={0.10} />
          ))}
        </>}
      </group>
    </RangeSurfaces>
  )
}

export default memo(RangeArchitecture)
