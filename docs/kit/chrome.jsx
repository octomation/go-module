'use client'

// What every page of a site wears: the bar with the rail of the family, the foot,
// the palette and the plate of a hand-off between the sites.
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { visibility } from './commands/text.mjs'
import { family, sibling } from './family.mjs'
import { Live } from './motion.jsx'
import { StageProvider, useStage } from './stage.jsx'

// ---------- the marks ----------

export function Mark({ kind, size = 24, className = '' }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, className: `mark ${className}` }
  if (kind === 'tool') {
    return (
      <svg {...common}>
        <path d="M4.5 6.5 11 12l-6.5 5.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="square" />
        <rect className="mark-lit" x="13" y="15.2" width="7.5" height="2.8" fill="var(--accent)" />
      </svg>
    )
  }
  if (kind === 'service') {
    return (
      <svg {...common}>
        <ellipse cx="12" cy="12" rx="10.2" ry="4.3" transform="rotate(-27 12 12)" stroke="currentColor" strokeWidth="1.5" />
        <rect className="mark-lit" x="9.2" y="9.2" width="5.6" height="5.6" fill="var(--accent)" />
        <rect x="19.2" y="5.4" width="3" height="3" fill="currentColor" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path className="mark-lit" d="M12 3 20 7.5 12 12 4 7.5z" fill="var(--accent)" />
      <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5 12 12l8-4.5M12 12v9" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

// ---------- the hand-off between the sites of the family ----------

const HandoffContext = createContext(() => {})
export const useHandoff = () => useContext(HandoffContext)

function Handoff({ site, children }) {
  const stage = useStage()
  const pathname = usePathname()
  const [target, setTarget] = useState(site)

  // arriving: the plate is up from the first paint and lifts when the page is ready
  useEffect(() => {
    const root = document.documentElement
    if (root.dataset.handoff !== 'arrive') return
    let done = false
    const lift = () => {
      if (done) return
      done = true
      root.dataset.handoff = 'lift'
      setTimeout(() => delete root.dataset.handoff, 950)
    }
    const onStage = document.querySelector('.stage')
    const timer = setTimeout(lift, onStage ? 1500 : 260)
    window.addEventListener('stage:ready', () => setTimeout(lift, 240), { once: true })
    return () => clearTimeout(timer)
  }, [])

  // a page restored from the history must not keep the plate of the departure
  useEffect(() => {
    const restore = event => {
      if (!event.persisted) return
      const root = document.documentElement
      delete root.dataset.handoff
      root.style.removeProperty('--accent')
      root.style.removeProperty('--hue')
      setTarget(site)
      stage?.preview(null)
    }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [site, stage])

  const leave = useCallback(
    (event, other) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return
      event.preventDefault()
      const root = document.documentElement
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      const live = Boolean(stage?.engine) && !calm
      setTarget(other)
      root.style.setProperty('--accent', other.accent)
      root.style.setProperty('--hue', other.hue)
      root.dataset.handoff = live ? 'leave-stage' : 'leave'
      if (live) {
        stage.preview(other)
        stage.engine.setView({ x: 0, y: 0, scale: 1.05, opacity: 1 })
      }
      const href = `${sibling(other, pathname)}#from=${site.slug}`
      setTimeout(() => window.location.assign(href), calm ? 0 : live ? 900 : 430)
    },
    [pathname, site, stage],
  )

  return (
    <HandoffContext value={leave}>
      {children}
      <div className="plate" aria-hidden="true" style={{ '--accent': target.accent }}>
        <div className="plate-in">
          <span className="plate-stage">
            {target.stage}
            <i>/03</i>
          </span>
          <span className="plate-name">{target.short}</span>
          <span className="plate-line">{target.line}</span>
          <span className="plate-track">
            <i />
          </span>
        </div>
      </div>
    </HandoffContext>
  )
}

// ---------- the rail: the family as three stages ----------

export function Rail({ site, className = '' }) {
  const leave = useHandoff()
  const pathname = usePathname()
  const stage = useStage()
  return (
    <nav className={`rail ${className}`} aria-label="The Typical Go family">
      {family.map(item => {
        const current = item.slug === site.slug
        return (
          <a
            key={item.slug}
            href={current ? undefined : sibling(item, pathname)}
            aria-current={current ? 'true' : undefined}
            className="rail-item"
            style={{ '--accent': item.accent }}
            onClick={current ? undefined : event => leave(event, item)}
            onPointerEnter={current ? undefined : () => stage?.preview(item)}
            onPointerLeave={current ? undefined : () => stage?.preview(null)}
            onFocus={current ? undefined : () => stage?.preview(item)}
            onBlur={current ? undefined : () => stage?.preview(null)}
          >
            <span className="rail-no">{item.stage}</span>
            <span className="rail-name">{item.short}</span>
          </a>
        )
      })}
    </nav>
  )
}

// ---------- the bar ----------

function TopBar({ site }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.documentElement.toggleAttribute('data-menu', open)
  }, [open])
  const section = pathname.startsWith('/docs') ? 'docs' : pathname.startsWith('/changelog') ? 'changelog' : 'home'
  const links = (
    <>
      <Link href="/docs/" aria-current={section === 'docs' ? 'page' : undefined}>
        Docs
      </Link>
      <Link href="/changelog/" aria-current={section === 'changelog' ? 'page' : undefined}>
        Releases
      </Link>
      <a href={site.github} target="_blank" rel="noreferrer">
        GitHub <span className="arrow">↗</span>
      </a>
    </>
  )
  // The menu stands beside the bar, not inside it: the blur of the bar would
  // make the bar the box that a fixed child is laid out in.
  return (
    <>
      <header className="bar" data-solid={solid || open ? '' : undefined}>
        <div className="bar-in">
          <Link href="/" className="brand" aria-label={`${site.name}, home`}>
            <Mark kind={site.kind} />
            <span className="brand-name">
              Typical Go <b>{site.kind}</b>
            </span>
          </Link>
          <Rail site={site} className="bar-rail" />
          <div className="bar-right">
            <div className="bar-links">{links}</div>
            <button type="button" className="bar-key" onClick={() => window.dispatchEvent(new Event('palette:open'))} aria-label="Open the command palette">
              <kbd>⌘</kbd>
              <kbd>K</kbd>
            </button>
            <a className="btn btn-primary btn-small bar-cta" href={site.generate} target="_blank" rel="noreferrer">
              Use this template
              <span className="slot" />
            </a>
            <button type="button" className="bar-menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
              <span className="sr">Menu</span>
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>
      <div className="menu" id="menu" hidden={!open}>
        <div className="menu-links">{links}</div>
        <p className="eyebrow">The family</p>
        <Rail site={site} className="menu-rail" />
        <a className="btn btn-primary" href={site.generate} target="_blank" rel="noreferrer">
          Use this template
          <span className="slot" />
        </a>
      </div>
    </>
  )
}

// ---------- the palette ----------

function Palette({ site, index }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const router = useRouter()
  const leave = useHandoff()
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)

  const items = useMemo(() => {
    const actions = [
      { group: 'Start', title: 'Use this template', hint: 'github.com', href: site.generate, external: true },
      { group: 'Start', title: 'Copy the create command', hint: ['gh repo create', visibility(site.create)].filter(Boolean).join(' · '), copy: site.create },
      ...index.map(page => ({ group: page.group, title: page.title, hint: page.hint, href: page.href })),
      ...family.filter(item => item.slug !== site.slug).map(item => ({ group: 'Family', title: item.name, hint: `${item.stage} · ${item.line}`, member: item })),
      { group: 'Elsewhere', title: 'Repository on GitHub', hint: site.repo, href: site.github, external: true },
      { group: 'Elsewhere', title: 'Ask a question', hint: 'Discussions', href: `${site.github}/discussions`, external: true },
    ]
    const needle = query.trim().toLowerCase()
    if (!needle) return actions
    return actions.filter(item => `${item.title} ${item.hint} ${item.group}`.toLowerCase().includes(needle))
  }, [query, index, site])

  useEffect(() => setAt(0), [query])
  useEffect(() => {
    const open = () => {
      if (dialog.current?.open) return
      setQuery('')
      dialog.current?.showModal()
      input.current?.focus()
    }
    const onKey = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        dialog.current?.open ? dialog.current.close() : open()
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('palette:open', open)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('palette:open', open)
    }
  }, [])

  const run = (item, event) => {
    if (!item) return
    dialog.current?.close()
    if (item.copy) navigator.clipboard?.writeText(item.copy).catch(() => {})
    else if (item.member) leave(event, item.member)
    else if (item.external) window.open(item.href, '_blank', 'noreferrer')
    else router.push(item.href)
  }

  const onKeyDown = event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setAt(value => Math.min(items.length - 1, value + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setAt(value => Math.max(0, value - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(items[at], { button: 0, preventDefault() {} })
    }
  }

  let group = ''
  return (
    <dialog ref={dialog} className="palette" aria-label="Command palette" onClick={event => event.target === dialog.current && dialog.current.close()}>
      <div className="palette-in">
        <label className="palette-field">
          <span className="sr">Search the site</span>
          <span className="palette-prompt" aria-hidden="true">
            ›
          </span>
          <input
            ref={input}
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Go to a page, a release, a sibling…"
            autoComplete="off"
            spellCheck="false"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[at] ? `palette-${at}` : undefined}
          />
          <kbd>esc</kbd>
        </label>
        <ul className="palette-list" id="palette-list" role="listbox">
          {items.length === 0 && <li className="palette-none">Nothing by that name.</li>}
          {items.map((item, i) => {
            const head = item.group !== group
            group = item.group
            return (
              <li key={`${item.group}-${item.title}`} role="presentation">
                {head && <span className="palette-group">{item.group}</span>}
                <button
                  type="button"
                  id={`palette-${i}`}
                  role="option"
                  aria-selected={i === at}
                  className="palette-item"
                  style={item.member ? { '--accent': item.member.accent } : undefined}
                  onPointerMove={() => setAt(i)}
                  onClick={event => run(item, event)}
                >
                  <span className="palette-dot" />
                  <span>{item.title}</span>
                  <span className="palette-hint">{item.hint}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </dialog>
  )
}

// ---------- the foot ----------

function Foot({ site }) {
  const leave = useHandoff()
  const pathname = usePathname()
  return (
    <footer className="foot">
      <div className="foot-in">
        <div className="foot-brand">
          <Link href="/" className="brand">
            <Mark kind={site.kind} />
            <span className="brand-name">
              Typical Go <b>{site.kind}</b>
            </span>
          </Link>
          <p>{site.description}</p>
        </div>
        <div className="foot-cols">
          <div>
            <p className="foot-head">Template</p>
            <Link href="/docs/">Quick start</Link>
            <Link href="/changelog/">Releases</Link>
            <a href={site.github} target="_blank" rel="noreferrer">
              Source
            </a>
            <a href={`${site.github}/discussions`} target="_blank" rel="noreferrer">
              Discussions
            </a>
          </div>
          <div>
            <p className="foot-head">Family</p>
            {family.map(item =>
              item.slug === site.slug ? (
                <span key={item.slug} className="foot-here" style={{ '--accent': item.accent }}>
                  {item.short}
                </span>
              ) : (
                <a key={item.slug} href={sibling(item, pathname)} style={{ '--accent': item.accent }} onClick={event => leave(event, item)}>
                  {item.short}
                </a>
              ),
            )}
          </div>
          <div>
            <p className="foot-head">OctoLab</p>
            <a href="https://github.com/octolab" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href="https://hugs.octolab.net/" target="_blank" rel="noreferrer">
              Hugs
            </a>
            <a href="https://makefiles.octolab.org/" target="_blank" rel="noreferrer">
              Makefiles
            </a>
            <a href="https://taskfiles.octolab.org/" target="_blank" rel="noreferrer">
              Taskfiles
            </a>
          </div>
        </div>
      </div>
      <div className="foot-word" aria-hidden="true">
        typical go
      </div>
      <div className="foot-base">
        <span>MIT © {new Date().getFullYear()} OctoLab</span>
        <span>
          {site.stage}/03 · {site.short}
        </span>
      </div>
    </footer>
  )
}

export function Chrome({ site, index = [], children }) {
  return (
    <StageProvider site={site}>
      <Handoff site={site}>
        <Live />
        <a className="skip" href="#content">
          Skip to the content
        </a>
        <TopBar site={site} />
        {children}
        <Foot site={site} />
        <Palette site={site} index={index} />
      </Handoff>
    </StageProvider>
  )
}
