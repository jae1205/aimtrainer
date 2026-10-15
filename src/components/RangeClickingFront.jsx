import { memo } from 'react'
import { Block, Plaque } from './RangeDetails'

function RangeClickingFront({ opening, backZ, floorY, ceilingY, wallX }) {
  const half = opening.width / 2
  const bottom = opening.centerY - opening.height / 2
  const top = opening.centerY + opening.height / 2
  const sideWidth = wallX - half

  return (
    <group name="range-front">
      {/* Oversize the recessed panel behind the frame so perspective never exposes a dark gap. */}
      <mesh name="clicking-target-backdrop" position={[0, (ceilingY + floorY) / 2, opening.targetZ - 0.26]}>
        <planeGeometry args={[wallX * 2 + 0.4, ceilingY - floorY + 0.4]} />
        <meshBasicMaterial color="#2c3b32" toneMapped={false} fog={false} />
      </mesh>
      <Block position={[0, (ceilingY + top) / 2, backZ - 0.22]}
        size={[wallX * 2, ceilingY - top, 0.36]} color="#686f62" />
      <Block position={[0, (floorY + bottom) / 2, backZ - 0.22]}
        size={[wallX * 2, bottom - floorY, 0.36]} color="#596653" />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block position={[side * (half + sideWidth / 2), opening.centerY, backZ - 0.22]}
            size={[sideWidth, opening.height, 0.36]} color="#646e60" />
          <Block position={[side * (half + 0.14), opening.centerY, backZ + 0.03]}
            size={[0.28, opening.height + 0.55, 0.44]} color="#798375" metalness={0.22} />
        </group>
      ))}
      <Block position={[0, top + 0.14, backZ + 0.03]}
        size={[opening.width + 0.58, 0.28, 0.44]} color="#788274" metalness={0.22} />
      <Block position={[0, bottom - 0.16, backZ + 0.04]}
        size={[opening.width + 0.58, 0.32, 0.48]} color="#657660" metalness={0.22} />
      <Block position={[0, top + 0.67, backZ + 0.06]}
        size={[opening.width + 0.58, 0.49, 0.35]} color="#28382f" />
      <Plaque position={[0, top + 0.69, backZ + 0.26]} width={3.25} height={0.34}
        title="AIMFORGE" subtitle="CLICKING RANGE" />
      <Block position={[0, floorY + 0.15, backZ + 0.19]}
        size={[opening.width + 0.65, 0.29, 0.53]} color="#495b45" />
    </group>
  )
}

export default memo(RangeClickingFront)
