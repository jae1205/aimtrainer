import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Block, Plaque, RangeSurfaces, RepeatedBlocks, Strip, Surface } from './RangeDetails'

const FLOOR = -2
const CEILING = 4.5
const REAR = 0.65
const WALL_HEIGHT = CEILING - FLOOR
const WALL_CENTER = (CEILING + FLOOR) / 2
export const TARGET_WINDOW = { width: 5.2, height: 3.1, centerY: 1.25, targetZ: -12.34 }
const PALETTE = {
  concrete: '#716f66',
  liner: '#4d5652',
  backing: '#343d39',
  steel: '#5b6360',
  darkSteel: '#353e3c',
  rubber: '#464a43',
  paint: '#97783f',
  light: '#e6dfcc',
}

function apertureShape(width, minY, maxY, opening, margin = 0) {
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, minY)
  shape.lineTo(width / 2, minY)
  shape.lineTo(width / 2, maxY)
  shape.lineTo(-width / 2, maxY)
  shape.closePath()
  const half = opening.width / 2 + margin
  const low = opening.centerY - opening.height / 2 - margin
  const high = opening.centerY + opening.height / 2 + margin
  const hole = new THREE.Path()
  hole.moveTo(-half, low)
  hole.lineTo(-half, high)
  hole.lineTo(half, high)
  hole.lineTo(half, low)
  hole.closePath()
  shape.holes.push(hole)
  return shape
}

function TargetPortal({ halfWidth, frontZ, opening, wide }) {
  const { width, height, centerY } = opening
  const { wall, frame } = useMemo(() => {
    // The wall has a slightly bigger cut-out than the collar. The collar
    // overlaps it in depth, with no coincident reveals or corner faces.
    const wall = new THREE.ShapeGeometry(apertureShape(halfWidth * 2, FLOOR, CEILING, opening, 0.14))
    const frame = new THREE.ExtrudeGeometry(
      apertureShape(width + 0.52, centerY - height / 2 - 0.26, centerY + height / 2 + 0.26, opening),
      { depth: 0.27, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2 },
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
      <Block position={[0, top + 0.52, frontZ + 0.055]} size={[width + 0.54, 0.42, 0.21]} color={PALETTE.darkSteel} />
      <Plaque position={[0, top + 0.52, frontZ + 0.175]} width={2.4} height={0.31}
        title={wide ? 'CLICKING BAY' : 'PRECISION BAY'} subtitle="AIMFORGE" background={PALETTE.darkSteel} />
      <Block position={[0, FLOOR + 0.22, frontZ + 0.08]} size={[width + 0.52, 0.37, 0.26]} color={PALETTE.liner} />
      {!wide && [-1, 1].map(side => (
        <Block key={side} position={[side * 4.43, WALL_CENTER, frontZ + 0.045]}
          size={[2.35, 4.65, 0.19]} color={PALETTE.liner} />
      ))}
    </>
  )
}

function RangeArchitecture({ opening, wide = false, switching = false, subtitle }) {
  const halfWidth = switching ? 8.5 : 6
  const frontZ = opening ? opening.targetZ + 0.34 : -19.55
  const rearStop = opening ? opening.targetZ - 0.88 : frontZ
  const depth = REAR - rearStop
  const midZ = (REAR + rearStop) / 2
  const bays = switching ? [-17, -13.6, -10.2, -6.8, -3.4, 0] : [-10.3, -7.7, -5.1, -2.5, 0.1]
  const sideSigns = switching ? 7.45 : 4.43
  const hasPortal = Boolean(opening)

  return (
    <RangeSurfaces>
      <group name="range-interior">
        <Surface position={[0, FLOOR, midZ]} rotation={[-Math.PI / 2, 0, 0]} size={[halfWidth * 2, depth]}
          color={PALETTE.rubber} roughness={0.94} />
        <Surface position={[0, CEILING, midZ]} rotation={[Math.PI / 2, 0, 0]} size={[halfWidth * 2, depth]}
          color={PALETTE.backing} />
        <Surface position={[0, WALL_CENTER, REAR]} rotation={[0, Math.PI, 0]} size={[halfWidth * 2, WALL_HEIGHT]}
          color={PALETTE.concrete} />
        <mesh position={[0, WALL_CENTER, rearStop]}>
          <planeGeometry args={[halfWidth * 2, WALL_HEIGHT]} />
          <meshBasicMaterial color={switching ? '#3b4842' : '#35443d'} toneMapped={false} fog={false} />
        </mesh>
        {[-1, 1].map(side => (
          <group key={side}>
            <Surface position={[side * halfWidth, WALL_CENTER, midZ]} rotation={[0, -side * Math.PI / 2, 0]}
              size={[depth, WALL_HEIGHT]} color={PALETTE.concrete} />
            <Block position={[side * (halfWidth - 0.14), FLOOR + 0.29, midZ]} size={[0.29, 0.59, depth - 0.15]}
              color={PALETTE.darkSteel} />
            <Block position={[side * (halfWidth - 0.23), CEILING - 0.32, midZ]} size={[0.45, 0.31, depth - 0.18]}
              color={PALETTE.darkSteel} />
            <Block position={[side * (halfWidth - 1.35), FLOOR + 0.008, midZ]} size={[0.10, 0.039, depth - 0.64]}
              color={PALETTE.paint} roughness={0.94} metalness={0} />
            {bays.slice(0, -1).map(z => (
              <group key={z}>
                <Block position={[side * (halfWidth - 0.065), 0.36, z + 0.98]}
                  size={[0.19, 3.15, switching ? 2.67 : 2.10]} color={PALETTE.liner} />
                <Block position={[side * (halfWidth - 0.26), 0.96, z - 0.52]}
                  size={[0.31, 6.03, 0.25]} color={PALETTE.steel} roughness={0.72} />
              </group>
            ))}
            {bays.map(z => (
              <group key={z}>
                <Block position={[side * (halfWidth * 0.52), CEILING - 0.15, z]}
                  size={[0.40, 0.21, switching ? 2.56 : 1.82]} color={PALETTE.darkSteel} />
                <Strip position={[side * (halfWidth * 0.52), CEILING - 0.27, z]}
                  size={[0.26, 0.06, switching ? 2.39 : 1.65]} color={PALETTE.light} />
              </group>
            ))}
          </group>
        ))}
        <RepeatedBlocks items={bays.slice(0, -1).map(z => ({
          position: [0, CEILING - 0.16, z - (switching ? 1.7 : 1.3)],
          size: [halfWidth * 2 - 1.2, 0.34, 0.27],
        }))} color={PALETTE.darkSteel} />
        <Block position={[2.05, 0.26, REAR - 0.11]} size={[1.45, 4.46, 0.23]} color={PALETTE.darkSteel} />
        <Block position={[2.05, 0.29, REAR - 0.247]} size={[1.29, 4.25, 0.08]} color={PALETTE.steel} />
        <Plaque position={[2.05, 2.75, REAR - 0.026]} rotation={[0, Math.PI, 0]} width={0.95} height={0.24}
          title="EXIT" background={PALETTE.darkSteel} />
      </group>
      <group name="range-front">
        {hasPortal ? <TargetPortal halfWidth={halfWidth} frontZ={frontZ} opening={opening} wide={wide} /> : <>
          <Block position={[0, CEILING - 0.33, frontZ + 0.10]} size={[halfWidth * 2 - 0.16, 0.65, 0.24]}
            color={PALETTE.darkSteel} />
          <Plaque position={[0, CEILING - 0.32, frontZ + 0.235]} width={3.45} height={0.40}
            title={subtitle} subtitle="AIMFORGE" background={PALETTE.darkSteel} />
          <Block position={[0, FLOOR + 0.25, frontZ + 0.18]} size={[halfWidth * 2 - 0.16, 0.50, 0.37]}
            color={PALETTE.liner} />
          {[-1, 1].map(side => (
            <Block key={side} position={[side * 8, WALL_CENTER, frontZ + 0.11]}
              size={[0.55, 5.43, 0.3]} color={PALETTE.steel} />
          ))}
        </>}
        {!wide && [-1, 1].map(side => (
          <Plaque key={side} position={[side * sideSigns, 1.8, frontZ + 0.162]} width={0.78} height={0.3}
            title={side < 0 ? 'LANE 01' : 'LANE 02'} background={PALETTE.darkSteel} />
        ))}
      </group>
    </RangeSurfaces>
  )
}

export default memo(RangeArchitecture)
