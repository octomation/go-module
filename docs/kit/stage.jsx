'use client'

// The stage of a landing: one canvas behind the page and the scenes that direct it.
// A scene is a section of the page; the scene under the middle of the screen says
// what shape the blocks take and where the object stands.
import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import { member } from './family.mjs'

const StageContext = createContext(null)
const NARROW = 900
// A scene gives the scale of a cube. The other shapes reach further from the
// centre, and are fitted so that every one takes about the same room.
const FIT = { prompt: 0.6, orbit: 0.56 }
// The prompt is a sign: it reads from the front only. Where a scene would spin
// the object, the sign sways instead and keeps its face to the reader.
const FLAT = { prompt: { yaw: -0.44, pitch: 0.3 } }
function fitted(form, view) {
  const next = { sway: 0, ...view, scale: (view.scale ?? 1) * (FIT[form] ?? 1) }
  const flat = FLAT[form]
  if (flat && next.spin !== 0) Object.assign(next, flat, { spin: 0, sway: 0.3 })
  return next
}

function createStage(site) {
  const stage = {
    site,
    engine: null,
    scenes: new Set(),
    active: null,
    held: false,
    want: { form: 'scatter', params: {}, view: {}, accent: site.accent },
    apply(stagger) {
      const { engine, want } = stage
      if (!engine || stage.held) return
      engine.setFormation(want.form, want.params, stagger === undefined ? undefined : { stagger })
      engine.setView(fitted(want.form, want.view))
      engine.setAccent(want.accent)
    },
    scene(form, params = {}, view = {}, stagger) {
      stage.want.form = form
      stage.want.params = { ...params }
      stage.want.view = { x: 0, y: 0, scale: 1, yaw: -0.62, pitch: 0.36, spin: 0.08, opacity: 1, fold: 1, ...view }
      stage.apply(stagger)
    },
    params(params) {
      Object.assign(stage.want.params, params)
      if (!stage.held) stage.engine?.setParams(params)
    },
    accent(hex) {
      stage.want.accent = hex
      if (!stage.held) stage.engine?.setAccent(hex)
    },
    // Show another member of the family for a while: its shape and its colour.
    preview(other) {
      if (!stage.engine) return
      if (!other) {
        stage.held = false
        stage.apply(0.35)
        return
      }
      stage.held = true
      stage.engine.setFormation(other.form, { yours: 1, steady: true }, { stagger: 0.35 })
      stage.engine.setView(fitted(other.form, stage.want.view))
      stage.engine.setAccent(other.accent)
    },
    anchor(name) {
      return stage.engine?.anchor(name) ?? null
    },
    // Reads first, then acts: nothing is written to the page between two
    // measurements, so the browser lays the page out once for the whole pass.
    measure() {
      const height = window.innerHeight
      const middle = height / 2
      const narrow = window.innerWidth < NARROW
      let next = null
      const seen = []
      for (const scene of stage.scenes) {
        const box = scene.el.getBoundingClientRect()
        if (box.bottom < -height || box.top > height * 2) continue
        const range = box.height - height
        const p = range > 0 ? Math.min(1, Math.max(0, -box.top / range)) : Math.min(1, Math.max(0, (middle - box.top) / box.height))
        if (box.top <= middle && box.bottom > middle) next = scene
        seen.push([scene, p])
      }
      const changed = next && next !== stage.active
      if (changed) stage.active = next
      // A scene may keep a place for the object in its own layout (data-place):
      // the object then stands where that place is on the screen, at any scroll.
      // data-fit says how many blocks wide the shape is: the object is then made
      // no wider than its place, and no larger than the scene asks.
      const active = stage.active
      if (active && active.place === undefined) active.place = active.el.querySelector('[data-place]')
      const spot = active?.place?.getBoundingClientRect()
      const own = active && { ...active.view, ...(narrow ? active.narrow : null) }
      let at = null
      if (spot?.width) {
        at = { x: ((spot.left + spot.width / 2) / window.innerWidth) * 2 - 1, y: 1 - ((spot.top + spot.height / 2) / height) * 2 }
        const wide = Number(active.place.dataset.fit)
        if (wide) at.scale = Math.min(own.scale ?? 1, spot.width / ((wide * height) / 2 / (stage.engine?.span ?? 6.48)))
      }

      if (changed) {
        stage.scene(next.form, typeof next.params === 'function' ? next.params() : next.params, { ...own, ...at }, next.stagger)
      } else if (at && !stage.held) {
        Object.assign(stage.want.view, at)
        stage.engine?.setView(fitted(stage.want.form, stage.want.view))
      }
      // after the scene is chosen: a scene that has just become the active one
      // must be able to say at once how far the reader is into it
      for (const [scene, p] of seen) scene.progress?.(p, stage)
    },
  }
  return stage
}

export function StageProvider({ site, children }) {
  const stage = useMemo(() => createStage(site), [site])
  useEffect(() => {
    let frame = 0
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        stage.measure()
      })
    }
    stage.schedule = schedule
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [stage])
  return <StageContext value={stage}>{children}</StageContext>
}

export const useStage = () => useContext(StageContext)

// The canvas. Until the engine is there, and where WebGL is not, the page stands
// on its own: nothing waits for the object.
export function Stage() {
  const stage = useStage()
  const canvas = useRef(null)
  useEffect(() => {
    let engine = null
    let gone = false
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const ready = () => {
      document.documentElement.dataset.stage = engine ? 'on' : 'off'
      window.dispatchEvent(new Event('stage:ready'))
    }
    const from = member(document.documentElement.dataset.from)
    // ask a spare canvas first: a browser without WebGL gets the picture, not an error
    const probe = document.createElement('canvas')
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) {
      ready()
      return
    }
    import('./three/engine.js')
      .then(({ Blocks }) => {
        if (gone) return
        engine = new Blocks(canvas.current, {
          accent: from ? from.accent : stage.site.accent,
          reduced,
          formation: from ? from.form : 'scatter',
          params: from ? { yours: 1, steady: true } : {},
        })
        const first = fitted(from ? from.form : stage.want.form, stage.want.view)
        engine.setView({ ...first, opacity: 0 })
        engine.pose.x = first.x ?? 0
        engine.pose.y = first.y ?? 0
        engine.pose.scale = first.scale ?? 1
        stage.engine = engine
        engine.start()
        engine.setView({ opacity: stage.want.view.opacity ?? 1 })
        // a visitor who came from a sibling sees its shape first, then this one
        setTimeout(() => !gone && stage.apply(from ? 0.7 : 0.9), from ? 520 : 60)
        ready()
      })
      .catch(ready)
    const observer = new ResizeObserver(() => engine?.resize())
    observer.observe(canvas.current)
    return () => {
      gone = true
      observer.disconnect()
      engine?.dispose()
      stage.engine = null
    }
  }, [stage])
  return <canvas ref={canvas} className="stage" aria-hidden="true" />
}

// A section that directs the stage while the middle of the screen is inside it.
// pin: for how many screens the section stays in place while its progress runs.
export function Scene({ as: Tag = 'section', form, params, view, narrow, stagger, pin, progress, className = '', children, ...rest }) {
  const stage = useStage()
  const el = useRef(null)
  const latest = useRef({})
  latest.current = { form, params, view, narrow, stagger, progress }
  useEffect(() => {
    if (!stage) return
    const scene = {
      el: el.current,
      get form() { return latest.current.form },
      get params() { return latest.current.params },
      get view() { return latest.current.view },
      get narrow() { return latest.current.narrow },
      get stagger() { return latest.current.stagger },
      progress: (p, s) => latest.current.progress?.(p, s),
    }
    stage.scenes.add(scene)
    stage.schedule?.()
    return () => {
      stage.scenes.delete(scene)
      if (stage.active === scene) stage.active = null
    }
  }, [stage])
  return (
    <Tag ref={el} className={`scene ${pin ? 'scene-pin' : ''} ${className}`} style={pin ? { '--pin': pin } : undefined} {...rest}>
      {pin ? <div className="scene-hold">{children}</div> : children}
    </Tag>
  )
}

// Keeps an element on a named point of the object.
export function Anchor({ name, className = '', children }) {
  const stage = useStage()
  const el = useRef(null)
  useEffect(() => {
    let frame = 0
    const scene = el.current?.closest('.scene')
    const follow = () => {
      const at = stage?.active?.el === scene && !stage.held ? stage.anchor(name) : null
      if (el.current) {
        if (at && !at.behind) {
          el.current.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`
          el.current.dataset.on = ''
        } else delete el.current.dataset.on
      }
      frame = requestAnimationFrame(follow)
    }
    frame = requestAnimationFrame(follow)
    return () => cancelAnimationFrame(frame)
  }, [stage, name])
  return (
    <div ref={el} className={`anchor ${className}`}>
      {children}
    </div>
  )
}
