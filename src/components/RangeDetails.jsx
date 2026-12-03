import { createContext, useContext, useEffect, useMemo } from 'react'
import { Instance, Instances } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const SurfaceContext = createContext(null)

export function RangeSurfaces({ children }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    const size = 256
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    const data = ctx.createImageData(size, size)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x * 2 * Math.PI / size
        const v = y * 2 * Math.PI / size
        // Seamless, muted concrete detail with no hard speckles to crawl at a distance.
        const mineral = 7 * Math.sin(2 * u + Math.sin(3 * v)) * Math.cos(v - 3 * u)
          + 4 * Math.cos(7 * u + 4 * v) * Math.sin(5 * v - 3 * u)
          + 2 * Math.sin(18 * u - 13 * v) * Math.sin(22 * v + 9 * u)
        const i = (y * size + x) * 4
        data.data[i] = data.data[i + 1] = data.data[i + 2] = 238 + mineral
        data.data[i + 3] = 255
      }
    }
    ctx.putImageData(data, 0, 0)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.minFilter = THREE.LinearMipmapLinearFilter
    map.anisotropy = 8
    return map
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  return <SurfaceContext.Provider value={texture}>{children}</SurfaceContext.Provider>
}

export function Surface({ position, rotation, size, color, roughness = 0.98 }) {
  const texture = useContext(SurfaceContext)
  const [width, height] = size
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(width, height)
    const uv = plane.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 5, uv.getY(i) * height / 5)
    return plane
  }, [width, height])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} position={position} rotation={rotation}>
    <meshStandardMaterial color={color} map={texture} roughness={roughness} />
  </mesh>
}

export function Block({ position, size, color, metalness = 0.08, roughness = 0.87 }) {
  const texture = useContext(SurfaceContext)
  const [width, height, depth] = size
  const geometry = useMemo(() => new RoundedBoxGeometry(width, height, depth, 1,
    Math.min(0.026, width * 0.18, height * 0.18, depth * 0.18)), [width, height, depth])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} position={position}>
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness}
        map={texture} />
    </mesh>
  )
}

export function Strip({ position, size, color = '#ead5b2' }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  )
}

export function RepeatedBlocks({ items, color }) {
  const texture = useContext(SurfaceContext)
  return (
    <Instances limit={items.length} range={items.length} frames={1}>
      <boxGeometry />
      <meshStandardMaterial color={color} roughness={0.87} metalness={0.08}
        map={texture} />
      {items.map(({ position, size }, i) => (
        <Instance key={i} position={position} scale={size} />
      ))}
    </Instances>
  )
}

export function Plaque({ position, rotation, width, height, title, subtitle, background }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = Math.round(1024 * height / width)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const size = canvas.height * 0.39
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#e5e3d2'
    ctx.font = '600 ' + size + 'px Arial, sans-serif'
    ctx.fillText(title, canvas.width / 2, canvas.height * (subtitle ? 0.41 : 0.5), canvas.width * 0.9)
    if (subtitle) {
      ctx.fillStyle = '#b6b6a6'
      ctx.font = '500 ' + canvas.height * 0.16 + 'px Arial, sans-serif'
      ctx.fillText(subtitle, canvas.width / 2, canvas.height * 0.75, canvas.width * 0.9)
    }
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    return map
  }, [width, height, title, subtitle, background])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}
