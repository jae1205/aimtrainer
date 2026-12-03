import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'

function FxaaFallback() {
  const { gl, scene, camera, size, viewport } = useThree()
  const ref = useRef(null)

  useLayoutEffect(() => {
    const composer = new EffectComposer(gl)
    const output = new OutputPass()
    const fxaa = new ShaderPass(FXAAShader)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(output)
    composer.addPass(fxaa)
    ref.current = { composer, fxaa }
    return () => {
      ref.current = null
      fxaa.dispose()
      output.dispose()
      composer.dispose()
    }
  }, [gl, scene, camera])

  useLayoutEffect(() => {
    const { composer, fxaa } = ref.current
    composer.setPixelRatio(viewport.dpr)
    composer.setSize(size.width, size.height)
    fxaa.uniforms.resolution.value.set(1 / composer.readBuffer.width, 1 / composer.readBuffer.height)
  }, [gl, scene, camera, viewport.dpr, size.width, size.height])

  useFrame((_, delta) => ref.current?.composer.render(delta), 1)
  return null
}

export default function RangeAntialiasing() {
  const gl = useThree(state => state.gl)
  const context = gl.getContext()
  // Retain the hardware resolve on supported devices and use FXAA if the
  // browser or driver silently drops antialiasing on the default framebuffer.
  if (context.getContextAttributes()?.antialias && context.getParameter(context.SAMPLES) > 0) return null
  return <FxaaFallback />
}
