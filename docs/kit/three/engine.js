// The object of the family: 125 blocks that take the shape of what is being built.
// Every block is a spring that follows its target, so a change of shape, of a
// parameter or of the scroll is the same motion and can be interrupted at any time.
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COUNT, createTarget, formations } from './formations.js'
import { afford, Pace } from './quality.js'

const BLOCK = 0.93
const FOV = 28
const DISTANCE = 26
const TAU = Math.PI * 2
// what of the view arrives on a spring, and what simply fades to its value
const SPRUNG = ['x', 'y', 'scale', 'yaw', 'pitch']
const EASED = ['sway', 'opacity']

const matrix = new Matrix4()
const position = new Vector3()
const rotation = new Quaternion()
const goal = new Quaternion()
const size = new Vector3()
const point = new Vector3()

// The room the blocks reflect: dark, with a soft light overhead and two strips.
// It is neutral on purpose: the colour of a site comes from the lights and the
// seams, so one room serves the whole family.
function studio() {
  const room = new Scene()
  const panel = (w, h, x, y, z, power) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color().setScalar(power) }))
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0, 0)
    room.add(mesh)
  }
  room.add(new Mesh(new BoxGeometry(60, 60, 60), new MeshBasicMaterial({ color: 0x06070a, side: BackSide })))
  // strips, not a ceiling: a face shows a streak of light and stays dark around it
  for (let i = -2; i <= 2; i++) panel(26, 1.5, i * 2.2, 22, 6 + i * 5.5, 6.5)
  panel(2.4, 26, -24, 4, 8, 5.4)
  panel(1.8, 22, 22, -2, -10, 4.2)
  panel(16, 1.6, 4, -20, 14, 1.8)
  return room
}

function hash(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export class Blocks {
  constructor(canvas, { accent = '#5ccfff', reduced = false, formation = 'scatter', params = {} } = {}) {
    this.canvas = canvas
    this.reduced = reduced
    this.time = 0
    this.last = 0
    this.frame = 0
    this.running = false
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    this.view = { x: 0, y: 0, scale: 1, yaw: -0.62, pitch: 0.36, spin: 0.08, sway: 0, opacity: 1, fold: 1 }
    this.pose = { ...this.view }
    this.speed = { x: 0, y: 0, scale: 0, yaw: 0, pitch: 0 }
    this.turned = 0
    this.turning = 0
    this.pace = new Pace()
    this.shown = ''
    this.formation = formation
    this.params = { ...params }
    this.target = createTarget()
    this.held = createTarget()
    this.release = new Float32Array(COUNT)
    this.gone = new Uint8Array(COUNT).fill(1)

    this.pos = new Float32Array(COUNT * 3)
    this.vel = new Float32Array(COUNT * 3)
    // where a block is heading right now: it follows the target with a short lag,
    // so that a block never starts or turns at once
    this.aim = new Float32Array(COUNT * 3)
    // the way to a new place is an arc: a step aside that fades on the way
    this.arc = new Float32Array(COUNT * 3)
    this.rot = new Float32Array(COUNT * 4)
    this.scale = new Float32Array(COUNT)
    this.glow = new Float32Array(COUNT)
    this.stiffness = new Float32Array(COUNT)
    this.damping = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      const k = reduced ? 420 : 24 + hash(i) * 22
      this.stiffness[i] = k
      this.damping[i] = 2 * Math.sqrt(k) * (reduced ? 1 : 0.66 + hash(i + 7) * 0.16)
    }

    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = NeutralToneMapping
    renderer.toneMappingExposure = 1
    this.renderer = renderer

    const scene = new Scene()
    const environment = new PMREMGenerator(renderer)
    scene.environment = environment.fromScene(studio(), 0.035).texture
    scene.environmentIntensity = 0.9
    environment.dispose()
    this.scene = scene

    this.camera = new PerspectiveCamera(FOV, 1, 0.1, 100)
    this.camera.position.set(0, 0, DISTANCE)

    this.accent = new Color(accent)
    this.accentGoal = new Color(accent)
    this.uniforms = { uAccent: { value: this.accent }, uEdge: { value: 0.3 }, uTime: { value: 0 } }

    const key = new DirectionalLight(0xffffff, 0.9)
    key.position.set(5, 10, 8)
    this.tint = new PointLight(this.accent, 420, 70, 1.5)
    this.tint.position.set(-9, -4, 10)
    this.rim = new PointLight(this.accent, 240, 70, 1.5)
    this.rim.position.set(10, 6, -9)
    scene.add(key, this.tint, this.rim)

    const geometry = new RoundedBoxGeometry(1, 1, 1, 3, 0.07)
    this.glowAttribute = new InstancedBufferAttribute(new Float32Array(COUNT), 1)
    this.glowAttribute.setUsage(DynamicDrawUsage)
    geometry.setAttribute('aGlow', this.glowAttribute)

    const material = new MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.34 })
    material.onBeforeCompile = shader => {
      shader.uniforms.uAccent = this.uniforms.uAccent
      shader.uniforms.uEdge = this.uniforms.uEdge
      shader.uniforms.uTime = this.uniforms.uTime
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;\nvarying vec3 vLocal;\nvarying vec3 vPlace;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vGlow = aGlow;
          vLocal = position;
          vPlace = (instanceMatrix * vec4(position, 1.0)).xyz;`,
        )
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uAccent;\nuniform float uEdge;\nuniform float uTime;\nvarying float vGlow;\nvarying vec3 vLocal;\nvarying vec3 vPlace;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 cell = abs(vLocal) * 2.0;
          float seam = max(min(cell.x, cell.y), max(min(cell.y, cell.z), min(cell.x, cell.z)));
          float edge = smoothstep(0.87, 0.975, seam);
          // a light that runs through the seams of the whole shape now and then
          float run = sin(dot(vPlace, vec3(0.42, 0.56, 0.3)) - uTime * 1.5);
          float shimmer = smoothstep(0.86, 1.0, run);
          totalEmissiveRadiance += uAccent * (edge * (uEdge * (0.7 + 2.6 * shimmer) + 2.0 * vGlow) + vGlow * vGlow * 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, uAccent, vGlow * 0.9);`,
        )
    }

    this.mesh = new InstancedMesh(geometry, material, COUNT)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    const tone = new Color()
    for (let i = 0; i < COUNT; i++) {
      const shade = 0.2 + hash(i + 3) * 0.16
      this.mesh.setColorAt(i, tone.setRGB(shade, shade * 1.03, shade * 1.1))
    }

    // the air around the object: a soft light of the colour of the site behind it
    this.aura = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        uniforms: { uColor: { value: this.accent } },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: AdditiveBlending,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 uColor; varying vec2 vUv;
          void main() {
            float d = length(vUv - 0.5) * 2.0;
            float a = pow(max(0.0, 1.0 - d), 2.4) * 0.26;
            // a grain finer than a step of colour, so that the fade leaves no rings
            float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
            a = max(0.0, a + grain * 0.012);
            gl_FragColor = vec4(uColor * a, a);
          }`,
      }),
    )
    this.aura.renderOrder = -1
    this.aura.position.z = -7
    scene.add(this.aura)

    const halo = new BufferGeometry()
    this.haloPosition = new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)
    this.haloGlow = new BufferAttribute(this.glow, 1).setUsage(DynamicDrawUsage)
    halo.setAttribute('position', this.haloPosition)
    halo.setAttribute('aGlow', this.haloGlow)
    this.haloUniforms = { uColor: { value: this.accent }, uSize: { value: 1 }, uLimit: { value: 512 } }
    this.halo = new Points(
      halo,
      new ShaderMaterial({
        uniforms: this.haloUniforms,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: AdditiveBlending,
        vertexShader: `attribute float aGlow; uniform float uSize; uniform float uLimit; varying float vGlow;
          void main() {
            vGlow = aGlow;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = min(uLimit, uSize * (0.35 + 0.65 * aGlow) / -mv.z) * step(0.02, aGlow);
          }`,
        fragmentShader: `uniform vec3 uColor; varying float vGlow;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = pow(max(0.0, 1.0 - d), 2.6) * vGlow * 0.5;
            gl_FragColor = vec4(uColor * a, a);
          }`,
      }),
    )
    this.halo.frustumCulled = false

    this.group = new Group()
    this.group.add(this.mesh, this.halo)
    scene.add(this.group)

    // every block starts in its place of the first formation
    this.fill()
    this.pos.set(this.target.pos)
    this.aim.set(this.target.pos)
    this.rot.set(this.target.rot)
    this.scale.set(this.target.scale)
    this.glow.set(this.target.glow)
    this.held.pos.set(this.target.pos)

    this.onPointer = event => {
      this.pointer.tx = (event.clientX / window.innerWidth) * 2 - 1
      this.pointer.ty = (event.clientY / window.innerHeight) * 2 - 1
    }
    this.onVisibility = () => (document.hidden ? this.stop() : this.start())
    this.tick = this.tick.bind(this)
    window.addEventListener('pointermove', this.onPointer, { passive: true })
    document.addEventListener('visibilitychange', this.onVisibility)
    this.resize()
  }

  fill() {
    const shape = formations[this.formation] || formations.scatter
    shape(this.target, this.params, this.reduced ? 0 : this.time)
  }

  // A new shape. The blocks leave one after another within `stagger` seconds.
  setFormation(name, params = {}, { stagger = 0.55 } = {}) {
    const same = name === this.formation
    this.formation = name
    this.params = { ...params }
    if (same) return
    this.held.pos.set(this.target.pos)
    this.held.rot.set(this.target.rot)
    this.held.scale.set(this.target.scale)
    this.held.glow.set(this.target.glow)
    const wait = this.reduced ? 0 : stagger
    for (let i = 0; i < COUNT; i++) {
      this.release[i] = this.time + (hash(i + 11) * 0.65 + (i / COUNT) * 0.35) * wait
      this.gone[i] = 0
    }
  }

  setParams(params) {
    Object.assign(this.params, params)
  }

  setView(view) {
    Object.assign(this.view, view)
  }

  setAccent(hex) {
    this.accentGoal.set(hex)
  }

  // Where a named point of the shape is on the page, in CSS pixels of the canvas.
  anchor(name) {
    const at = this.target.anchors[name]
    if (!at) return null
    point.set(at[0], at[1], at[2]).applyMatrix4(this.group.matrixWorld).project(this.camera)
    return { x: (point.x * 0.5 + 0.5) * this.width, y: (-point.y * 0.5 + 0.5) * this.height, behind: point.z > 1 }
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas
    if (!width || !height) return
    this.width = width
    this.height = height
    const dense = Math.min(window.devicePixelRatio || 1, 2)
    const ratio = dense * afford(width, height, dense) * this.pace.scale
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.span = Math.tan((FOV * Math.PI) / 360) * DISTANCE
    // a halo of 2.6 blocks around a lit block, in device pixels at distance 1
    this.haloUniforms.uSize.value = ((2.6 * 2 * height * ratio) / (2 * Math.tan((FOV * Math.PI) / 360))) * 1
    const range = this.renderer.getContext().getParameter(this.renderer.getContext().ALIASED_POINT_SIZE_RANGE)
    this.haloUniforms.uLimit.value = range ? range[1] : 256
    if (!this.running) this.render(0)
  }

  start() {
    if (this.running || document.hidden) return
    this.running = true
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.frame)
  }

  tick(now) {
    if (!this.running) return
    const took = now - this.last
    const dt = Math.min(0.034, took / 1000)
    this.last = now
    if (this.pace.frame(took)) this.resize()
    this.render(dt)
    this.frame = requestAnimationFrame(this.tick)
  }

  render(dt) {
    this.time += dt
    this.fill()
    const { pos, vel, aim, arc, rot, scale, glow, target, held, reduced } = this
    const steps = dt > 0.02 ? 2 : 1
    const h = dt / steps
    const settle = 1 - Math.exp(-dt * (reduced ? 40 : 7))
    const swing = 1 - Math.exp(-dt * (reduced ? 40 : 5))
    const follow = 1 - Math.exp(-dt * (reduced ? 60 : 9))
    const fade = Math.exp(-dt * 3.2)

    for (let i = 0; i < COUNT; i++) {
      const free = this.time >= this.release[i]
      const from = free ? target : held
      const a = i * 3
      const drift = reduced ? 0 : Math.sin(this.time * 0.7 + i * 1.9) * 0.028
      if (free && !this.gone[i]) {
        this.gone[i] = 1
        if (!reduced) {
          // by more for a longer way; the block is never pushed
          const reach = Math.min(1.6, 0.22 * Math.hypot(from.pos[a] - pos[a], from.pos[a + 1] - pos[a + 1], from.pos[a + 2] - pos[a + 2]))
          arc[a] = (hash(i + 21) - 0.5) * 2 * reach
          arc[a + 1] = (hash(i + 22) - 0.5) * 2 * reach
          arc[a + 2] = (hash(i + 23) - 0.5) * 2 * reach
        }
      }
      arc[a] *= fade
      arc[a + 1] *= fade
      arc[a + 2] *= fade
      aim[a] += (from.pos[a] + arc[a] - aim[a]) * follow
      aim[a + 1] += (from.pos[a + 1] + arc[a + 1] + drift - aim[a + 1]) * follow
      aim[a + 2] += (from.pos[a + 2] + arc[a + 2] - aim[a + 2]) * follow
      const k = this.stiffness[i]
      const c = this.damping[i]
      for (let step = 0; step < steps; step++) {
        vel[a] += (k * (aim[a] - pos[a]) - c * vel[a]) * h
        vel[a + 1] += (k * (aim[a + 1] - pos[a + 1]) - c * vel[a + 1]) * h
        vel[a + 2] += (k * (aim[a + 2] - pos[a + 2]) - c * vel[a + 2]) * h
        pos[a] += vel[a] * h
        pos[a + 1] += vel[a + 1] * h
        pos[a + 2] += vel[a + 2] * h
      }

      const b = i * 4
      rotation.set(rot[b], rot[b + 1], rot[b + 2], rot[b + 3])
      goal.set(from.rot[b], from.rot[b + 1], from.rot[b + 2], from.rot[b + 3])
      rotation.slerp(goal, swing)
      rot[b] = rotation.x
      rot[b + 1] = rotation.y
      rot[b + 2] = rotation.z
      rot[b + 3] = rotation.w
      scale[i] += (from.scale[i] - scale[i]) * settle
      glow[i] += (from.glow[i] - glow[i]) * settle

      position.set(pos[a], pos[a + 1], pos[a + 2])
      const s = Math.max(0.0001, scale[i] * BLOCK)
      matrix.compose(position, rotation, size.set(s, s, s))
      this.mesh.setMatrixAt(i, matrix)
      this.glowAttribute.array[i] = glow[i]
    }
    this.mesh.instanceMatrix.needsUpdate = true
    this.glowAttribute.needsUpdate = true
    this.haloPosition.needsUpdate = true
    this.haloGlow.needsUpdate = true

    // The object itself arrives on a spring that is exactly damped: it starts
    // slowly, never overshoots, and the answer does not depend on the frame rate.
    const { pose, view, speed, pointer } = this
    const w = reduced ? 40 : 5.2
    const decay = Math.exp(-w * dt)
    for (const key of SPRUNG) {
      const gap = pose[key] - view[key]
      const push = (speed[key] + w * gap) * dt
      pose[key] = view[key] + (gap + push) * decay
      speed[key] = (speed[key] - w * push) * decay
    }
    const ease = 1 - Math.exp(-dt * (reduced ? 40 : 3.4))
    for (const key of EASED) pose[key] += (view[key] - pose[key]) * ease
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 3))
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 3))
    if (view.spin === 0) {
      // a scene that does not spin shows the object from its own side: the turn
      // made so far settles on the nearest equal position (fold: how many the
      // shape has), and comes to it with the speed it had
      const step = TAU / (view.fold || 1)
      const goal = Math.round(this.turned / step) * step
      const gap = this.turned - goal
      const push = (this.turning + w * gap) * dt
      this.turned = goal + (gap + push) * decay
      this.turning = (this.turning - w * push) * decay
      pose.spin = this.turning
    } else {
      pose.spin += (view.spin - pose.spin) * ease
      this.turning = reduced ? 0 : pose.spin
      this.turned += this.turning * dt
    }
    const lean = reduced ? 0 : 1
    // sway: a shape that reads from one side only turns a little each way
    const sway = Math.sin(this.time * 0.42) * pose.sway * lean
    this.group.position.set(pose.x * this.span * this.camera.aspect, pose.y * this.span, 0)
    this.group.scale.setScalar(pose.scale)
    this.group.rotation.set(pose.pitch + pointer.y * 0.12 * lean, pose.yaw + this.turned + sway + pointer.x * 0.22 * lean, 0)
    this.group.updateMatrixWorld()
    this.aura.position.set(this.group.position.x, this.group.position.y, -7)
    this.aura.scale.setScalar(34 * pose.scale)
    this.uniforms.uTime.value = this.time

    this.accent.lerp(this.accentGoal, 1 - Math.exp(-dt * (reduced ? 40 : 4)))
    this.tint.color.copy(this.accent)
    this.rim.color.copy(this.accent)
    const shown = pose.opacity.toFixed(3)
    if (shown !== this.shown) {
      this.shown = shown
      this.canvas.style.opacity = shown
    }
    // a scene that hides the object does not pay for drawing it
    if (pose.opacity > 0.004 || view.opacity > 0) this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.stop()
    window.removeEventListener('pointermove', this.onPointer)
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.halo.geometry.dispose()
    this.halo.material.dispose()
    this.aura.geometry.dispose()
    this.aura.material.dispose()
    this.scene.environment?.dispose()
    this.renderer.dispose()
  }
}
