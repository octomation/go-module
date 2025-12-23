'use client'

// The parts of a documentation page that answer the reader: a code block that can
// be copied, tabs, the contents of the page and the navigation of the section.
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Children, useEffect, useId, useRef, useState } from 'react'
import { CopyIcon } from './motion.jsx'

const SHELL = new Set(['sh', 'shell', 'bash', 'zsh', 'console'])

export function CodeBlock({ language, filename, name = 'Copy the code', children }) {
  const box = useRef(null)
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(box.current.querySelector('code')?.innerText.replace(/\n$/, '') ?? '')
      setDone(true)
      setTimeout(() => setDone(false), 1600)
    } catch {}
  }
  return (
    <figure className="code" data-shell={SHELL.has(language) ? '' : undefined} ref={box}>
      <figcaption>
        <span className="code-name">{filename || (SHELL.has(language) ? 'terminal' : language || 'text')}</span>
        <button type="button" onClick={copy} data-done={done ? '' : undefined} aria-label={name}>
          <CopyIcon done={done} />
          <span>{done ? 'copied' : 'copy'}</span>
        </button>
      </figcaption>
      {children}
    </figure>
  )
}

export function TabsBox({ items, children }) {
  const id = useId()
  const [at, setAt] = useState(0)
  const panels = Children.toArray(children)
  const onKeyDown = event => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!move) return
    event.preventDefault()
    const next = (at + move + items.length) % items.length
    setAt(next)
    document.getElementById(`${id}-tab-${next}`)?.focus()
  }
  return (
    <div className="tabs">
      <div className="tabs-list" role="tablist" onKeyDown={onKeyDown}>
        {items.map((item, i) => (
          <button key={item} type="button" role="tab" id={`${id}-tab-${i}`} aria-selected={i === at} aria-controls={`${id}-panel-${i}`} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>
            {item}
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div key={i} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`} hidden={i !== at}>
          {/* without scripts every panel shows, under its own label */}
          <p className="tab-label">{items[i]}</p>
          {panel}
        </div>
      ))}
    </div>
  )
}

// The navigation of a section: groups of pages, the current one marked.
export function SideNav({ groups, label, numbered = false }) {
  const pathname = usePathname()
  const here = `${pathname.replace(/\/$/, '')}/`
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  const current = groups.flatMap(group => group.items).find(item => item.href === here)
  return (
    <nav className="side-nav" aria-label={label} data-open={open ? '' : undefined} data-numbered={numbered ? '' : undefined}>
      <button type="button" className="side-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{label}</span>
        <b>{current?.title}</b>
        <i aria-hidden="true" />
      </button>
      <div className="side-groups">
        {groups.map(group => (
          <div key={group.title} className="side-group">
            <p>{group.title}</p>
            <ul>
              {group.items.map(item => (
                <li key={item.href}>
                  <Link href={item.href} aria-current={item.href === here ? 'page' : undefined}>
                    <span>{item.title}</span>
                    {item.badge && <em>{item.badge}</em>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  )
}

// The contents of the page: the heading that is being read is marked.
export function Toc({ items }) {
  const [active, setActive] = useState(items[0]?.id)
  useEffect(() => {
    const headings = items.map(item => document.getElementById(item.id)).filter(Boolean)
    if (!headings.length) return
    let frame = 0
    const measure = () => {
      frame = 0
      const line = window.innerHeight * 0.28
      let current = headings[0].id
      for (const heading of headings) if (heading.getBoundingClientRect().top <= line) current = heading.id
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = headings[headings.length - 1].id
      setActive(current)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
    }
  }, [items])
  if (!items.length) return null
  return (
    <nav className="toc-nav" aria-label="On this page">
      <p>On this page</p>
      <ul>
        {items.map(item => (
          <li key={item.id} data-depth={item.depth}>
            <a href={`#${item.id}`} aria-current={item.id === active ? 'true' : undefined}>
              {item.value}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// How far the page is read: a hairline under the bar.
export function Progress() {
  const bar = useRef(null)
  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const room = document.documentElement.scrollHeight - window.innerHeight
      bar.current?.style.setProperty('--read', room > 0 ? (window.scrollY / room).toFixed(4) : 0)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])
  return <div ref={bar} className="read" aria-hidden="true" />
}
