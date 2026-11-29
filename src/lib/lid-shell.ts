import {
  AmbientLight, BufferGeometry, DirectionalLight, ExtrudeGeometry, Mesh, MeshPhongMaterial,
  PerspectiveCamera, PointLight, Scene, ShaderMaterial, Shape, Vector2, WebGLRenderer,
} from "three"

// All model and camera coordinates are CSS pixels. The glass lies in z=0,
// and the line y=z=0 runs through the actual lower edge of the glass.
export function createLidShell(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera()
  const metal = new MeshPhongMaterial({ color: 0x44464a, specular: 0x505358, shininess: 52 })
  // ExtrudeGeometry assigns material 0 to its caps and 1 to the bevel and sides.
  // Painting the glass on the cap leaves a single silhouette at every angle.
  const screen = new ShaderMaterial({
    uniforms: { panelSize: { value: new Vector2(1, 1) } },
    vertexShader: `
      uniform vec2 panelSize;
      varying vec2 screenUv;
      void main() {
        screenUv = vec2(0.5 + position.x / panelSize.x, 1.0 - position.y / panelSize.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 screenUv;
      void main() {
        float radius = length((screenUv - vec2(0.5, 0.8607)) / vec2(0.6584, 0.6585));
        float shade = mix(34.0, 17.0, clamp(radius * 2.0, 0.0, 1.0));
        shade = mix(shade, 9.0, clamp((radius - 0.5) * 4.0, 0.0, 1.0));
        shade = mix(shade, 0.0, clamp((radius - 0.75) * 4.0, 0.0, 1.0));
        gl_FragColor = vec4(vec3(shade / 255.0), 1.0);
      }`,
  })
  const lid = new Mesh(new BufferGeometry(), [screen, metal])
  scene.add(lid, new AmbientLight(0xffffff, 0.7))
  const fill = new DirectionalLight(0xe1e9f5, 1.25)
  fill.position.set(0.3, 0.9, 0.7)
  const softbox = new PointLight(0xfff5eb, 1, 0, 2)
  scene.add(fill, softbox)
  let fold = 1

  function draw(value: number) {
    fold = value
    lid.rotation.x = value * Math.PI / 2
    renderer.render(scene, camera)
  }

  function resize(width: number, height: number, radius: number, distance: number) {
    screen.uniforms.panelSize.value.set(width, height)
    const thickness = width * 8 / 960
    const bevel = thickness * 0.23
    const x = width / 2 - bevel
    const bottom = bevel
    const top = height - bevel
    const r = radius - bevel
    const shape = new Shape()
    shape.moveTo(x - r, top)
    shape.absarc(x - r, top - r, r, Math.PI / 2, 0, true)
    shape.lineTo(x, bottom + r)
    shape.absarc(x - r, bottom + r, r, 0, -Math.PI / 2, true)
    shape.lineTo(-x + r, bottom)
    shape.absarc(-x + r, bottom + r, r, -Math.PI / 2, -Math.PI, true)
    shape.lineTo(-x, top - r)
    shape.absarc(-x + r, top - r, r, Math.PI, Math.PI / 2, true)
    shape.closePath()
    lid.geometry.dispose()
    lid.geometry = new ExtrudeGeometry(shape, {
      depth: thickness - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
      bevelSegments: 5, curveSegments: 16,
    })
    lid.geometry.translate(0, 0, -thickness + bevel)

    // Off-axis frustum: the perspective origin of the HTML screen is the hinge.
    const padX = Math.ceil(width / 2 * height / (distance - height)) + 2
    const padY = Math.ceil(thickness * 2) + 2
    const w = width + 2 * padX
    const h = height + 2 * padY
    Object.assign(canvas.style, {
      left: `-${padX}px`, top: `-${padY}px`, width: `${w}px`, height: `${h}px`,
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.position.z = distance
    const near = distance - height - 2 * thickness
    const scale = near / distance
    camera.projectionMatrix.makePerspective(-w / 2 * scale, w / 2 * scale,
      (height + padY) * scale, -padY * scale, near, distance + 2 * thickness)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    softbox.position.set(-width * 0.48, height * 1.25, height * 1.6)
    softbox.intensity = height * height * 2.6
    draw(fold)
  }

  return {
    draw, resize,
    dispose() {
      lid.geometry.dispose()
      screen.dispose()
      metal.dispose()
      renderer.dispose()
    },
  }
}
