'use client'

// What moves on a page, besides the stage. Each part shows what the page already
// holds: without the scripts, and for a reader who asked for less motion, the last
// frame of everything is there from the start.
import { Children, cloneElement, Fragment, isValidElement, useEffect, useRef, useState } from 'react'
import { copyName, textOf } from './commands/text.mjs'

export function useSeen(options = { rootMargin: '0px 0px -10% 0px', threshold: 0.15 }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) {
      setSeen(true)
      return
    }
    const watch = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setSeen(true)
        watch.disconnect()
      }
    }, options)
    watch.observe(el)
    return () => watch.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen])
  return [ref, seen]
}

function words(node, counter) {
  if (typeof node === 'string') {
    return node.split(/(\s+)/).map((part, at) => {
      if (!part) return null
      // a line break keeps a space before it, so the text of the heading reads
      // "Skip to the code." and not "Skip tothe code."
      if (!part.trim()) return part.includes('\n') ? <Fragment key={at}>{' '}<br /></Fragment> : ' '
      return (
        <span key={at} data-word="" style={{ '--w': counter.n++ }}>
          {part}
        </span>
      )
    })
  }
  if (isValidElement(node)) {
    if (node.type === 'br') return node
    return cloneElement(node, undefined, Children.map(node.props.children, child => words(child, counter)))
  }
  return node
}

// The longest line of a heading, in characters: the styles size the largest type
// by it, so that a line of the widest site fits where a line of the narrowest does.
function longest(children) {
  const text = Children.toArray(children).filter(child => typeof child === 'string').join('')
  return Math.max(1, ...text.split('\n').map(line => line.trim().length))
}

// A heading that arrives word by word. A line break in the text is a line break.
export function Kinetic({ as: Tag = 'h2', className = '', after = 0, children, ...rest }) {
  const [ref, seen] = useSeen()
  const counter = { n: 0 }
  return (
    <Tag ref={ref} className={`kinetic ${seen ? 'in' : ''} ${className}`} style={{ '--after': `${after}ms`, '--chars': longest(children) }} {...rest}>
      {Children.map(children, child => words(child, counter))}
    </Tag>
  )
}

const NOW = { rootMargin: '0px', threshold: 0 }

// now: what stands on the first screen arrives at once, wherever it is on it.
export function Reveal({ as: Tag = 'div', className = '', i = 0, now = false, children, style, ...rest }) {
  const [ref, seen] = useSeen(now ? NOW : undefined)
  return (
    <Tag ref={ref} className={`reveal ${seen ? 'in' : ''} ${className}`} style={{ '--i': i, ...style }} {...rest}>
      {children}
    </Tag>
  )
}

// A command with a button that copies it. The button is named after what it
// copies, so that no two buttons of a page share a name.
export function Command({ children, className = '', label = copyName(textOf(children)) }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(children))
      setDone(true)
      setTimeout(() => setDone(false), 1600)
    } catch {}
  }
  return (
    <span className={`cmd ${className}`}>
      <code>{children}</code>
      <button type="button" onClick={copy} aria-label={label} data-done={done ? '' : undefined}>
        <CopyIcon done={done} />
      </button>
    </span>
  )
}

export function CopyIcon({ done }) {
  return done ? (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.5l3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.5 3.5v-.5a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

// Page-wide behaviour that needs one listener: the light under the pointer on
// cards, and the mark that the scripts are alive.
export function Live() {
  useEffect(() => {
    const root = document.documentElement
    root.dataset.live = ''
    const move = event => {
      const card = event.target.closest?.('.glow')
      if (!card) return
      const box = card.getBoundingClientRect()
      card.style.setProperty('--mx', `${event.clientX - box.left}px`)
      card.style.setProperty('--my', `${event.clientY - box.top}px`)
    }
    document.addEventListener('pointermove', move, { passive: true })
    return () => document.removeEventListener('pointermove', move)
  }, [])
  return null
}

// The time since the page was opened, as a mission clock.
export function useClock() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const timer = setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [])
  return seconds
}

export function clock(seconds) {
  const pad = value => String(value).padStart(2, '0')
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}
