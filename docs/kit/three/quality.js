// How many pixels the canvas is drawn with. A screen of any size starts within a
// budget, and when the frames keep coming late the canvas gives up resolution for
// pace. It only ever steps down: a page that found its pace keeps it.

// a full-screen canvas of a 16-inch laptop at two pixels per point
export const BUDGET = 3456 * 2234
const STEP = 0.78
const FLOOR = 0.6
const WINDOW = 90
const LATE = 22 // ms: a frame slower than this is below fifty a second
const WARMUP = 2400 // ms: the first frames compile the shaders and prove nothing

// The share of the wanted pixel ratio a canvas of this size can afford.
export function afford(width, height, ratio, budget = BUDGET) {
  const pixels = width * height * ratio * ratio
  return pixels > budget ? Math.sqrt(budget / pixels) : 1
}

export class Pace {
  constructor() {
    this.scale = 1
    this.frames = 0
    this.late = 0
    this.since = 0
  }

  // Takes the time one frame took, in milliseconds. Returns true when the canvas
  // must be made smaller: more than half of the last frames were late.
  frame(ms) {
    // a pause is not a slow frame: the tab was hidden or the page was busy loading
    if (ms > 250) {
      this.frames = 0
      this.late = 0
      return false
    }
    this.since += ms
    if (this.since < WARMUP || this.scale <= FLOOR) return false
    this.frames += 1
    if (ms > LATE) this.late += 1
    if (this.frames < WINDOW) return false
    const slow = this.late > WINDOW / 2
    this.frames = 0
    this.late = 0
    if (!slow) return false
    this.scale = Math.max(FLOOR, this.scale * STEP)
    return true
  }
}
