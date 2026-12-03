import { createContext, useContext, useEffect, useMemo } from 'react'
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

export function CurvedShell({ halfWidth, floor, ceiling, front, rear, colors }) {
  const texture = useContext(SurfaceContext)
  const geometry = useMemo(() => {
    const radius = 0.78
    const floorColor = new THREE.Color(colors.floor)
    const wallColor = new THREE.Color(colors.wall)
    const ceilingColor = new THREE.Color(colors.ceiling)
    const corners = [
      [halfWidth - radius, floor + radius, -Math.PI / 2, floorColor, wallColor],
      [halfWidth - radius, ceiling - radius, 0, wallColor, ceilingColor],
      [-halfWidth + radius, ceiling - radius, Math.PI / 2, ceilingColor, wallColor],
      [-halfWidth + radius, floor + radius, Math.PI, wallColor, floorColor],
    ]
    const perimeter = []
    const segments = 8
    for (const [centerX, centerY, start, fromColor, toColor] of corners) {
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        const angle = start + t * Math.PI / 2
        const x = Math.cos(angle)
        const y = Math.sin(angle)
        perimeter.push({
          x: centerX + radius * x,
          y: centerY + radius * y,
          nx: -x,
          ny: -y,
          color: fromColor.clone().lerp(toColor, t),
        })
      }
    }
    perimeter.push(perimeter[0])

    // One continuous inward-facing mesh removes the seams between wall,
    // floor and ceiling. Each arc meets the flat surfaces with the same normal.
    const positions = []
    const normals = []
    const tints = []
    const uvs = []
    const indices = []
    const perimeterLength = perimeter.reduce((sum, point, index) => {
      const previous = perimeter[index - 1]
      return previous ? sum + Math.hypot(point.x - previous.x, point.y - previous.y) : sum
    }, 0)
    const tilesPerMeter = Math.round(perimeterLength / 5) / perimeterLength
    let length = 0
    for (let i = 0; i < perimeter.length; i++) {
      const { x, y, nx, ny, color } = perimeter[i]
      const previous = perimeter[i - 1]
      if (previous) length += Math.hypot(x - previous.x, y - previous.y)
      positions.push(x, y, front, x, y, rear)
      normals.push(nx, ny, 0, nx, ny, 0)
      tints.push(color.r, color.g, color.b, color.r, color.g, color.b)
      uvs.push(length * tilesPerMeter, 0, length * tilesPerMeter, (rear - front) / 5)
      if (previous) {
        const j = i * 2
        indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
      }
    }
    const shell = new THREE.BufferGeometry()
    shell.setIndex(indices)
    shell.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    shell.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    shell.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3))
    shell.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    return shell
  }, [halfWidth, floor, ceiling, front, rear, colors])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh name="rounded-range-shell" geometry={geometry}>
    <meshStandardMaterial map={texture} roughness={0.96} vertexColors />
  </mesh>
}

export function Block({ position, size, color, metalness = 0.08, roughness = 0.87, radius = 0.026 }) {
  const texture = useContext(SurfaceContext)
  const [width, height, depth] = size
  const geometry = useMemo(() => new RoundedBoxGeometry(width, height, depth, radius > 0.04 ? 2 : 1,
    Math.min(radius, width * 0.4, height * 0.4, depth * 0.4)), [width, height, depth, radius])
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
