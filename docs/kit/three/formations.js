// The shapes the 125 blocks of the family take. A formation fills the targets of
// every block for a moment of time: position, rotation, scale and glow. Block 0 is
// "yours": the one block the template leaves to its user.
import { Quaternion, Vector3 } from 'three'

export const COUNT = 125

const TAU = Math.PI * 2
const q = new Quaternion()
const v = new Vector3()
const UP = new Vector3(0, 1, 0)

function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createTarget() {
  return {
    pos: new Float32Array(COUNT * 3),
    rot: new Float32Array(COUNT * 4),
    scale: new Float32Array(COUNT),
    glow: new Float32Array(COUNT),
    anchors: {},
  }
}

function put(target, i, x, y, z, scale = 1, glow = 0) {
  target.pos[i * 3] = x
  target.pos[i * 3 + 1] = y
  target.pos[i * 3 + 2] = z
  target.rot[i * 4] = 0
  target.rot[i * 4 + 1] = 0
  target.rot[i * 4 + 2] = 0
  target.rot[i * 4 + 3] = 1
  target.scale[i] = scale
  target.glow[i] = glow
}

function turn(target, i, quaternion) {
  target.rot[i * 4] = quaternion.x
  target.rot[i * 4 + 1] = quaternion.y
  target.rot[i * 4 + 2] = quaternion.z
  target.rot[i * 4 + 3] = quaternion.w
}

// The scatter: what a project is before it is set up. Fixed for a page, so that a
// block returns to the place it left.
const scatter = (() => {
  const next = random(20261218)
  const cloud = createTarget()
  for (let i = 0; i < COUNT; i++) {
    const angle = next() * TAU
    const radius = 5 + next() * 5
    const lift = (next() - 0.5) * 11
    put(cloud, i, Math.cos(angle) * radius * 0.95 + 1.2, lift, Math.sin(angle) * radius * 0.8 - 3, 0.45 + next() * 0.4, 0)
    q.set(next() - 0.5, next() - 0.5, next() - 0.5, next() - 0.5).normalize()
    turn(cloud, i, q)
  }
  return cloud
})()

function copy(from, to, i) {
  to.pos[i * 3] = from.pos[i * 3]
  to.pos[i * 3 + 1] = from.pos[i * 3 + 1]
  to.pos[i * 3 + 2] = from.pos[i * 3 + 2]
  to.rot[i * 4] = from.rot[i * 4]
  to.rot[i * 4 + 1] = from.rot[i * 4 + 1]
  to.rot[i * 4 + 2] = from.rot[i * 4 + 2]
  to.rot[i * 4 + 3] = from.rot[i * 4 + 3]
  to.scale[i] = from.scale[i]
  to.glow[i] = from.glow[i]
}

// built: the share of the blocks that have found their place, in the order of
// their numbers; the rest stay in the scatter. Block 0 is placed with the first.
function unbuild(target, built) {
  if (built >= 1) return
  const placed = Math.floor(built * COUNT)
  for (let i = Math.max(1, placed); i < COUNT; i++) copy(scatter, target, i)
  if (placed < 1) copy(scatter, target, 0)
}

// The cells of a 5×5×5 cube, bottom layer first, each layer from its centre out.
// Cell 0 is the top corner that faces the camera: the place of "yours".
const cubeCells = (() => {
  const cells = []
  for (let y = -2; y <= 2; y++) {
    const layer = []
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) layer.push([x, y, z])
    layer.sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2]))
    cells.push(...layer)
  }
  const mine = cells.findIndex(cell => cell[0] === 2 && cell[1] === 2 && cell[2] === 2)
  const [corner] = cells.splice(mine, 1)
  return [corner, ...cells]
})()

// yours: 0 keeps the last block in the air over its place, 1 puts it in.
function cube(target, params, time) {
  const yours = params.yours ?? 0
  for (let i = 0; i < COUNT; i++) {
    const [x, y, z] = cubeCells[i]
    put(target, i, x, y, z, 1, 0)
  }
  const hover = (1 - yours) * (1.55 + Math.sin(time * 1.4) * 0.12)
  put(target, 0, 2 + hover * 0.55, 2 + hover, 2 + hover * 0.55, 1, 1)
  q.setFromAxisAngle(UP, (1 - yours) * time * 0.5)
  turn(target, 0, q)
  target.anchors.yours = [target.pos[0], target.pos[1], target.pos[2]]
  unbuild(target, params.built ?? 1)
}

// The cube taken apart by layers. active: the layer that is being read, -1 for none.
function stack(target, params, time) {
  const active = params.active ?? -1
  const spread = params.spread ?? 1
  for (let i = 0; i < COUNT; i++) {
    const [x, y, z] = cubeCells[i]
    const layer = y + 2
    const on = layer === active
    put(target, i, x, y * (1 + 0.92 * spread), z + (on ? 1.5 : 0), 1, on ? 0.34 : 0)
  }
  target.glow[0] = 1
  if (active !== 4) target.pos[1] += 0.12 + Math.sin(time * 1.4) * 0.05
  for (let layer = 0; layer < 5; layer++) {
    const on = layer === active
    target.anchors[`layer${layer}`] = [2.6, (layer - 2) * (1 + 0.92 * spread), 2.6 + (on ? 1.5 : 0)]
  }
  target.anchors.yours = [target.pos[0], target.pos[1], target.pos[2]]
  unbuild(target, params.built ?? 1)
}

// Five gates over a track: the checks a push runs through. progress moves the
// block of the user through them, and a gate it has passed stays lit.
const GATES = 5
const gateCells = []
for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.max(Math.abs(a), Math.abs(b)) === 2) gateCells.push([a, b])

function pipeline(target, params, time) {
  const progress = Math.min(1, Math.max(0, params.progress ?? 0))
  const span = 3.6
  const runner = -span * 2.6 + progress * span * 5.2
  let i = 1
  for (let gate = 0; gate < GATES; gate++) {
    const x = (gate - 2) * span
    const passed = runner > x
    const near = Math.max(0, 1 - Math.abs(runner - x) / 1.6)
    for (const [a, b] of gateCells) {
      put(target, i++, x, b * 0.95, a * 0.95, 0.86, passed ? 0.3 + near * 0.5 : near * 0.25)
    }
    target.anchors[`gate${gate}`] = [x, 2.7, 0]
  }
  const rest = COUNT - i
  for (let k = 0; k < rest; k++) {
    const row = k % 2
    const along = Math.floor(k / 2) / (Math.ceil(rest / 2) - 1)
    const x = (along - 0.5) * span * 5.4
    put(target, i++, x, -3.2, (row - 0.5) * 1.1, 0.5, x < runner ? 0.22 : 0)
  }
  put(target, 0, runner, Math.sin(time * 2.2) * 0.1, 0, 1, 1)
  q.setFromAxisAngle(v.set(1, 0, 0), time * 1.3 + progress * 9)
  turn(target, 0, q)
  target.anchors.yours = [runner, 0, 0]
  unbuild(target, params.built ?? 1)
}

// ">_": a chevron and the cursor after it, five blocks deep. The cursor is the
// place where the user types: it is lit and it blinks.
const promptCells = (() => {
  const rows = ['XX...........', '.XXX.........', '...XXX.......', '.....XXX.....', '...XXX.......', '.XXX.........', 'XX.....XXXXXX']
  const chevron = []
  const cursor = []
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== 'X') continue
      const cell = [c - 6, 3 - r]
      if (r === 6 && c >= 7) cursor.push(cell)
      else chevron.push(cell)
    }
  })
  const cells = []
  // the cursor first: block 0 is its front corner, the rest of it follows
  for (let d = 2; d >= -2; d--) for (const [x, y] of [...cursor].reverse()) cells.push([x, y, d, true])
  for (const [x, y] of chevron) for (let d = -2; d <= 2; d++) cells.push([x, y, d, false])
  return cells
})()

function prompt(target, params, time) {
  const pitch = 0.84
  const wave = (time * 0.9) % 1
  const blink = params.steady ? 1 : 0.42 + 0.58 * (wave < 0.56 ? 1 : Math.max(0, 1 - (wave - 0.56) * 9) + Math.max(0, (wave - 0.9) * 10))
  for (let i = 0; i < COUNT; i++) {
    const [x, y, d, lit] = promptCells[i]
    put(target, i, x * pitch, y * pitch + 0.2, d * pitch, 0.84, lit ? 0.5 * blink : 0)
  }
  target.glow[0] = Math.max(0.55, blink)
  target.anchors.yours = [target.pos[0], target.pos[1], target.pos[2]]
  target.anchors.cursor = [3.5 * pitch, -3 * pitch + 0.2, 2 * pitch]
  unbuild(target, params.built ?? 1)
}

// A core, four transports on a ring and the traffic between them. active: the
// transport that is being read, -1 for all of them.
const coreCells = (() => {
  const cells = []
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) cells.push([x, y, z])
  const mine = cells.findIndex(cell => cell[0] === 1 && cell[1] === 1 && cell[2] === 1)
  const [corner] = cells.splice(mine, 1)
  return [corner, ...cells]
})()
const tiltA = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.38)
const tiltB = new Quaternion().setFromAxisAngle(new Vector3(0.9, 0, 0.44).normalize(), -1.02)
const ring = new Vector3()
const spot = new Vector3()
const satellites = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]

function orbit(target, params, time) {
  const active = params.active ?? -1
  const radius = 6.3
  const sweep = time * 0.11
  let i = 0
  for (const [x, y, z] of coreCells) put(target, i++, x, y, z, 1, 0)
  target.glow[0] = 1

  for (let k = 0; k < 4; k++) {
    const angle = sweep + (k * TAU) / 4 + 0.6
    ring.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius).applyQuaternion(tiltA)
    satellites[k].copy(ring)
    const on = active === -1 || active === k
    for (let c = 0; c < 8; c++) {
      spot.set((c & 1) - 0.5, ((c >> 1) & 1) - 0.5, ((c >> 2) & 1) - 0.5).multiplyScalar(0.66)
      put(target, i++, ring.x + spot.x, ring.y + spot.y, ring.z + spot.z, 0.6, active === k ? 0.55 : on ? 0.1 : 0)
    }
    target.anchors[`sat${k}`] = [ring.x, ring.y + 0.9, ring.z]
  }

  let bead = 0
  for (let slot = 0; slot < 36; slot++) {
    if (slot % 9 === 0) continue
    const angle = sweep + (slot * TAU) / 36 + 0.6
    ring.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius).applyQuaternion(tiltA)
    put(target, i, ring.x, ring.y, ring.z, 0.3, 0.04)
    q.setFromAxisAngle(UP, -angle).premultiply(tiltA)
    turn(target, i++, q)
    bead++
  }

  for (let slot = 0; slot < 24; slot++) {
    const angle = -time * 0.17 + (slot * TAU) / 24
    ring.set(Math.cos(angle) * 3.9, 0, Math.sin(angle) * 3.9).applyQuaternion(tiltB)
    put(target, i, ring.x, ring.y, ring.z, 0.24, 0.1)
    q.setFromAxisAngle(UP, -angle).premultiply(tiltB)
    turn(target, i++, q)
  }

  // packets: a request goes in, the answer comes back
  const packets = COUNT - i
  for (let p = 0; p < packets; p++) {
    const k = p % 4
    const on = active === -1 || active === k
    const phase = (time * (params.calm ? 0 : 0.42) + p * 0.277) % 1
    const inward = phase < 0.5 ? phase * 2 : 2 - phase * 2
    const eased = inward * inward * (3 - 2 * inward)
    spot.copy(satellites[k]).multiplyScalar(1 - eased * 0.74)
    put(target, i++, spot.x, spot.y, spot.z, on ? 0.2 : 0.001, on ? 0.9 : 0)
  }
  target.anchors.core = [0, 2.1, 0]
  target.anchors.yours = [1, 1, 1]
  unbuild(target, params.built ?? 1)
}

// One release and the channels it reaches: the release on the left, a dock per
// channel on the right, and the records that travel from one to the others.
// count: how many channels there are, up to four; active: the channel that is
// being read, -1 for all of them.
const docks = [new Vector3(), new Vector3(), new Vector3(), new Vector3()]
const DOCK_DEPTH = [1.5, -0.6, 0.9, -1.4]

function relay(target, params, time) {
  const count = Math.max(1, Math.min(4, params.count ?? 4))
  const active = params.active ?? -1
  const from = -6.2
  const to = 6
  const pitch = 0.84
  let i = 0
  for (const [x, y, z] of coreCells) put(target, i++, from + x, y, z, 1, 0)
  target.glow[0] = 1

  // few channels stand on wider docks, so that the shape keeps its weight
  const side = count > 2 ? 2 : 3
  const apart = count > 2 ? 2.9 : 4.6
  for (let k = 0; k < count; k++) {
    const y = ((count - 1) / 2 - k) * apart
    const z = count > 2 ? DOCK_DEPTH[k] : k ? -1 : 1
    docks[k].set(to, y, z)
    const glow = active === k ? 0.6 : active === -1 ? 0.16 : 0.03
    for (let a = 0; a < side; a++) {
      for (let b = 0; b < 2; b++) {
        for (let c = 0; c < side; c++) {
          put(target, i++, to + (a - (side - 1) / 2) * pitch, y + (b - 0.5) * pitch, z + (c - (side - 1) / 2) * pitch, 0.8, glow)
        }
      }
    }
    target.anchors[`dock${k}`] = [to + (side * pitch) / 2 + 0.3, y, z]
  }

  // the records: each leaves the release, fans out and lands on its dock
  const per = Math.floor((COUNT - i) / count)
  const start = from + 1.7
  const end = to - (side * pitch) / 2 - 0.35
  for (let k = 0; k < count; k++) {
    const on = active === -1 || active === k
    for (let j = 0; j < per; j++) {
      const t = (j / per + time * (params.calm ? 0 : 0.075)) % 1
      const bend = t * t * (3 - 2 * t)
      const edge = Math.min(1, Math.min(t, 1 - t) * 8)
      put(target, i++, start + (end - start) * t, docks[k].y * bend, docks[k].z * bend, (on ? 0.27 : 0.15) * edge, active === k ? 0.85 : on ? 0.4 : 0.04)
    }
  }
  // what is left over waits inside the release
  while (i < COUNT) put(target, i++, from, 0, 0, 0.001, 0)
  target.anchors.yours = [from + 1, 1, 1]
  target.anchors.release = [from, 2.1, 0]
  unbuild(target, params.built ?? 1)
}

// A sphere: the same blocks as a field around what the page talks about.
const sphereCells = (() => {
  const cells = []
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - ((i + 0.5) / COUNT) * 2
    const r = Math.sqrt(1 - y * y)
    const angle = i * Math.PI * (3 - Math.sqrt(5))
    cells.push([Math.cos(angle) * r, y, Math.sin(angle) * r])
  }
  // block 0 takes the cell that looks at the camera from above
  cells.sort((a, b) => b[1] + b[2] + b[0] * 0.4 - (a[1] + a[2] + a[0] * 0.4))
  return cells
})()

function sphere(target, params, time) {
  const radius = params.radius ?? 4.5
  for (let i = 0; i < COUNT; i++) {
    const [x, y, z] = sphereCells[i]
    const breathe = 1 + Math.sin(time * 0.8 + i * 0.37) * 0.025
    put(target, i, x * radius * breathe, y * radius * breathe, z * radius * breathe, 0.72, 0)
    q.setFromUnitVectors(UP, v.set(x, y, z))
    turn(target, i, q)
  }
  target.glow[0] = 1
  target.anchors.yours = [target.pos[0], target.pos[1], target.pos[2]]
  unbuild(target, params.built ?? 1)
}

function cloud(target) {
  for (let i = 0; i < COUNT; i++) copy(scatter, target, i)
  target.glow[0] = 1
  target.scale[0] = 1
  target.anchors.yours = [target.pos[0], target.pos[1], target.pos[2]]
}

export const formations = { cube, stack, pipeline, prompt, orbit, relay, sphere, scatter: cloud }
