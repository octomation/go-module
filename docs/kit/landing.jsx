'use client'

// The landing of a template: the same story on every site of the family, told with
// the facts of this one. A site gives the copy (landing/copy.mjs) and the scene of
// its own domain; the kit gives the sections and the stage.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Mark, useHandoff } from './chrome.jsx'
import { family, sibling } from './family.mjs'
import { pin } from './commands/text.mjs'
import { clock, Command, Kinetic, Reveal, useClock, useSeen } from './motion.jsx'
import { Anchor, Scene, Stage, useStage } from './stage.jsx'

const base = process.env.BASE_PATH || ''

// ---------- the first screen ----------

function Hero({ site, copy, latest }) {
  const stage = useStage()
  const { hero } = copy
  return (
    <Scene className="hero" form={site.form} params={hero.params} view={{ x: 0.27, y: -0.03, scale: 0.88, ...hero.view }} narrow={{ x: 0, y: 0.25, scale: 0.56, ...hero.narrow }} stagger={0.9} data-label="Start">
      <div className="hero-in">
        {latest && (
          <Reveal now>
            <Link className="pill" href={`/changelog/${latest.version}/`}>
              <b>{latest.version}</b>
              <span>{latest.slogan}</span>
              <span className="arrow">→</span>
            </Link>
          </Reveal>
        )}
        {/* the heading names the product above its slogan */}
        <h1 className="hero-title">
          <Reveal as="span" className="eyebrow" i={1} now>
            {site.name}
          </Reveal>
          {/* the text of the heading reads as the title of the page: name — slogan */}
          <span className="sr-only"> — </span>
          <Kinetic as="span" className="display">
            {hero.title}
          </Kinetic>
        </h1>
        <Reveal as="p" className="lead haze" i={3} now>
          {hero.lead}
        </Reveal>
        <Reveal className="hero-actions" i={4} now>
          <a
            className="btn btn-primary"
            href={site.generate}
            target="_blank"
            rel="noreferrer"
            onPointerEnter={() => stage.params(hero.over)}
            onPointerLeave={() => stage.params(hero.params)}
            onFocus={() => stage.params(hero.over)}
            onBlur={() => stage.params(hero.params)}
          >
            Use this template
            <span className="slot" />
          </a>
          <Link className="btn btn-ghost" href="/docs/">
            Quick start <span className="arrow">→</span>
          </Link>
        </Reveal>
        <Reveal className="hero-or" i={5} now>
          <span>or</span>
          <Command label="Copy the command that creates the repository">{site.create}</Command>
        </Reveal>
        {site.createNote && (
          <Reveal as="p" className="hero-note" i={5} now>
            {site.createNote}
          </Reveal>
        )}
      </div>
      <Anchor name={hero.tag.anchor} className="tag">
        <span>{hero.tag.text}</span>
      </Anchor>
      <Reveal as="ul" className="facts" i={6} now>
        {hero.facts.map(fact => (
          <li key={fact.label}>
            <b>{fact.value}</b>
            <span>{fact.label}</span>
          </li>
        ))}
      </Reveal>
    </Scene>
  )
}

// ---------- the week you skip ----------

function Chores({ site, copy }) {
  const { chores } = copy
  const total = chores.items.length
  const [done, setDone] = useState(0)
  const last = useRef(0)
  const progress = (p, stage) => {
    const built = Math.min(1, Math.max(0, (p - 0.06) / 0.8))
    const count = Math.round(built * total)
    if (stage.active?.el.classList.contains('chores')) stage.params({ built: 0.04 + built * 0.96, yours: p > 0.93 ? 1 : 0 })
    if (count !== last.current) {
      last.current = count
      setDone(count)
    }
  }
  return (
    <Scene
      className="chores"
      pin={3.6}
      form={site.form}
      params={{ built: 0.04, yours: 0 }}
      view={{ x: 0.27, y: 0, scale: 0.92, spin: 0.14, ...chores.view }}
      narrow={{ x: 0.1, y: 0.1, scale: 0.6, opacity: 0.22, ...chores.narrow }}
      stagger={0.5}
      progress={progress}
      data-label={chores.eyebrow}
    >
      <div className="chores-in">
        <div className="chores-head haze">
          <p className="eyebrow">{chores.eyebrow}</p>
          <h2 className="title chores-title" data-done={done === total ? '' : undefined}>
            <span>{chores.title}</span>
            <span aria-hidden={done !== total}>{chores.after}</span>
          </h2>
        </div>
        <ol className="chores-list haze" style={{ '--n': total }}>
          {chores.items.map((item, i) => (
            <li key={item.text} data-done={i < done ? '' : undefined} data-next={i === done ? '' : undefined}>
              <span className="chores-no">{String(i + 1).padStart(2, '0')}</span>
              <span className="chores-text">{item.text}</span>
              <span className="chores-by">{item.by}</span>
            </li>
          ))}
        </ol>
        <p className="chores-count">
          <b>{String(done).padStart(2, '0')}</b>
          <span>/ {total}</span>
          <i>{chores.count}</i>
        </p>
      </div>
    </Scene>
  )
}

// ---------- what is in the box ----------

function Box({ copy }) {
  const { box } = copy
  const layers = box.layers
  const [active, setActive] = useState(layers.length - 1)
  const last = useRef(active)
  const progress = (p, stage) => {
    const step = Math.min(layers.length - 1, Math.floor(p * layers.length * 0.999))
    const next = layers.length - 1 - step
    if (next !== last.current) {
      last.current = next
      setActive(next)
    }
    if (stage.active?.el.classList.contains('box')) stage.params({ active: last.current })
  }
  return (
    <Scene
      className="box"
      pin={3.4}
      form="stack"
      params={() => ({ active: last.current })}
      view={{ x: -0.25, y: -0.02, scale: 0.76, yaw: -0.78, pitch: 0.3, spin: 0, fold: 4 }}
      narrow={{ x: 0, y: 0.55, scale: 0.31 }}
      progress={progress}
      data-label={box.eyebrow}
    >
      <div className="box-in">
        <div className="box-text haze">
          <p className="eyebrow">{box.eyebrow}</p>
          <Kinetic className="title">{box.title}</Kinetic>
          <ol className="layers">
            {[...layers].reverse().map((layer, i) => {
              const index = layers.length - 1 - i
              return (
                <li key={layer.name} data-on={index === active ? '' : undefined} data-yours={layer.yours ? '' : undefined}>
                  <div className="layer-head">
                    <span className="layer-no">L{index + 1}</span>
                    <h3>{layer.name}</h3>
                    <span className="layer-who">{layer.yours ? 'yours' : 'done'}</span>
                  </div>
                  <div className="layer-body">
                    <div>
                      <p>{layer.text}</p>
                      <ul>
                        {layer.files.map(file => (
                          <li key={file} className="chip">
                            {file}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </Scene>
  )
}

// ---------- the first push ----------

function Run({ copy }) {
  const { run } = copy
  const stage = useStage()
  const [ref, seen] = useSeen({ threshold: 0.45 })
  const [act, setAct] = useState(0)
  const [step, setStep] = useState(-1)
  const [round, setRound] = useState(0)
  const steps = run.acts[act].steps
  const here = useRef(false)

  useEffect(() => {
    if (!seen) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (calm) {
      setStep(steps.length)
      return
    }
    setStep(-1)
    let at = -1
    const timer = setInterval(() => {
      at += 1
      setStep(at)
      if (at >= steps.length) {
        clearInterval(timer)
        if (act === 0) setTimeout(() => setAct(1), 1500)
      }
    }, 780)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, act, round])

  const share = Math.min(1, Math.max(0, (step + 0.4) / steps.length))
  useEffect(() => {
    if (here.current) stage.params({ progress: share })
  }, [share, stage])

  return (
    <Scene
      className="run"
      form="pipeline"
      params={() => ({ progress: share })}
      view={{ x: 0.29, y: 0.13, scale: 0.56, yaw: -0.5, pitch: 0.24, spin: 0, ...run.view }}
      narrow={{ x: 0, y: 0.3, scale: 0.34, opacity: 0.75, ...run.narrow }}
      progress={(p, s) => {
        here.current = s.active?.el.classList.contains('run')
      }}
      data-label={run.eyebrow}
    >
      <div className="run-in" ref={ref}>
        <div className="run-text haze">
          <p className="eyebrow">{run.eyebrow}</p>
          <Kinetic className="title">{run.title}</Kinetic>
          <Reveal as="p" className="lead" i={2}>
            {run.lead}
          </Reveal>
        </div>
        <Reveal className="console glow" i={3}>
          <div className="console-bar" role="tablist" aria-label="What runs">
            {run.acts.map((item, i) => (
              <button
                key={item.name}
                type="button"
                role="tab"
                aria-selected={i === act}
                onClick={() => {
                  setAct(i)
                  setRound(value => value + 1)
                }}
              >
                <i />
                {item.name}
              </button>
            ))}
            <span className="console-state" data-done={step >= steps.length ? '' : undefined}>
              {step >= steps.length ? run.done : 'running'}
            </span>
          </div>
          <div className="console-body" role="tabpanel">
            <p className="console-cmd">
              <span>$</span> {run.acts[act].command}
            </p>
            <ol>
              {steps.map((item, i) => (
                <li key={item.job} data-state={i < step ? 'done' : i === step ? 'run' : 'wait'}>
                  <span className="console-mark" />
                  <span className="console-job">{item.job}</span>
                  <span className="console-note">{item.note}</span>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </Scene>
  )
}

// ---------- where a release goes ----------

// The five hues of the showcases of Hugs, in the order of its own mark.
const HUGS = [155, 75, 222, 300, 25]

function Reach({ site, copy, latest }) {
  const { reach } = copy
  const stage = useStage()
  const [ref, seen] = useSeen({ threshold: 0.3 })
  const [active, setActive] = useState(0)
  const held = useRef(false)
  const here = useRef(false)
  const count = reach.channels.length
  // the name of a channel on its copy button; two channels of one name differ by type
  const named = item => (reach.channels.filter(other => other.name === item.name).length > 1 ? `${item.name} (${item.type})` : item.name)

  // the channels take turns while nobody points at one of them
  useEffect(() => {
    if (!seen || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => {
      if (here.current && !held.current) setActive(value => (value + 1) % count)
    }, 2600)
    return () => clearInterval(timer)
  }, [seen, count])

  useEffect(() => {
    if (here.current) stage.params({ active })
  }, [active, stage])

  const hold = index => () => {
    held.current = true
    setActive(index)
  }
  const free = () => {
    held.current = false
  }

  return (
    <Scene
      className="reach"
      form="relay"
      params={() => ({ count, active })}
      view={{ x: -0.5, y: 0.02, scale: 0.5, yaw: -0.4, pitch: 0.2, spin: 0, sway: 0.14, ...reach.view }}
      narrow={{ x: 0, y: 0.34, scale: 0.26, opacity: 0.5, ...reach.narrow }}
      progress={(p, s) => {
        here.current = s.active?.el.classList.contains('reach')
      }}
      data-label={reach.eyebrow}
    >
      <div className="reach-in" ref={ref}>
        <div className="reach-place" data-place="" data-fit="19" aria-hidden="true" />
        <div className="reach-main">
          <div className="reach-text haze">
            <p className="eyebrow">{reach.eyebrow}</p>
            <Kinetic className="title">{reach.title}</Kinetic>
            <Reveal as="p" className="lead" i={2}>
              {reach.lead}
            </Reveal>
          </div>
          <Reveal className="hub glow" i={3}>
            <div className="hub-bar">
              <a className="hub-name" href={reach.home} target="_blank" rel="noreferrer">
                <span className="hub-hues" aria-hidden="true">
                  {HUGS.map(hue => (
                    <i key={hue} style={{ '--h': hue }} />
                  ))}
                </span>
                Hugs
              </a>
              <span className="hub-what">
                {site.slug}
                {latest?.stable ? ` ${latest.stable}` : ''} · {count} channels
              </span>
              <span className="hub-state">{reach.state}</span>
            </div>
            <ol className="channels">
              {reach.channels.map((item, i) => (
                <li key={item.type} data-on={i === active ? '' : undefined} style={{ '--h': item.hue }} onPointerEnter={hold(i)} onPointerLeave={free} onFocus={hold(i)} onBlur={free}>
                  <div className="channel-head">
                    <i className="channel-mark" />
                    <b>{item.name}</b>
                    <span>{item.what}</span>
                    <a href={item.href} target="_blank" rel="noreferrer">
                      {item.host} <span className="arrow">↗</span>
                    </a>
                  </div>
                  {item.command && (
                    <Command className="channel-cmd" label={`Copy the ${named(item)} command`}>
                      {pin(item.command, latest?.stable)}
                    </Command>
                  )}
                </li>
              ))}
            </ol>
            <p className="hub-note">
              {reach.note}{' '}
              <Link href={reach.connect}>
                {reach.how} <span className="arrow">→</span>
              </Link>
            </p>
          </Reveal>
        </div>
      </div>
      {reach.channels.map((item, i) => (
        <Anchor key={item.type} name={`dock${i}`} className="dock">
          <span style={{ '--h': item.hue }} data-on={i === active ? '' : undefined}>
            {item.type}
          </span>
        </Anchor>
      ))}
    </Scene>
  )
}

// ---------- the scene of the domain ----------

function Domain({ copy, children }) {
  const { domain } = copy
  return (
    <Scene className="domain" form={domain.form} params={domain.params} view={domain.view} narrow={{ x: 0, y: 0.34, scale: 0.4, opacity: 0.35, ...domain.narrow }} data-label={domain.label}>
      <div className="domain-in">
        <div className="domain-text haze">
          <p className="eyebrow">{domain.eyebrow}</p>
          <Kinetic className="title">{domain.title}</Kinetic>
          <Reveal as="p" className="lead" i={2}>
            {domain.lead}
          </Reveal>
        </div>
        <Reveal className="domain-show" i={3}>
          {children}
        </Reveal>
      </div>
    </Scene>
  )
}

// ---------- people and agents ----------

function Agents({ site, copy }) {
  const { agents } = copy
  return (
    <Scene
      className="agents"
      form="sphere"
      params={{}}
      view={{ x: 0.34, y: 0, scale: 0.8, spin: 0.2, opacity: 0.7 }}
      narrow={{ x: 0, y: 0.32, scale: 0.42, opacity: 0.35 }}
      data-label="For agents"
    >
      <div className="agents-in">
        <div className="agents-text haze">
          <p className="eyebrow">{agents.eyebrow}</p>
          <Kinetic className="title">{agents.title}</Kinetic>
          <Reveal as="p" className="lead" i={2}>
            {agents.lead}
          </Reveal>
          <Reveal as="ul" className="agents-points" i={3}>
            {agents.points.map(item => (
              <li key={item.name}>
                <span className={`chip ${item.soon ? '' : 'chip-accent'}`}>{item.soon ? 'next releases' : 'today'}</span>
                <b>{item.name}</b>
                <span>{item.text}</span>
              </li>
            ))}
          </Reveal>
        </div>
        <Reveal className="brief glow" i={4}>
          <div className="brief-bar">
            <span className="brief-who">
              <i />
              prompt for your agent
            </span>
            <Command className="brief-copy" label="Copy the prompt">
              {agents.prompt}
            </Command>
          </div>
          <p className="brief-text">{agents.prompt}</p>
          <ol className="brief-trace">
            {agents.trace.map((line, i) => (
              <li key={line} style={{ '--i': i }}>
                {line}
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </Scene>
  )
}

// ---------- the family ----------

function Lineup({ site, copy }) {
  const stage = useStage()
  const leave = useHandoff()
  return (
    <Scene className="lineup" form={site.form} params={copy.hero.over} view={{ x: 0, y: 0.3, scale: 0.4, opacity: 0 }} data-label="The family">
      <div className="lineup-in">
        <div className="lineup-head">
          <p className="eyebrow">{copy.lineup.eyebrow}</p>
          <Kinetic className="title">{copy.lineup.title}</Kinetic>
          <Reveal as="p" className="lead" i={2}>
            {copy.lineup.lead}
          </Reveal>
        </div>
        <ol className="lineup-cards">
          {family.map((item, i) => {
            const current = item.slug === site.slug
            const Tag = current ? 'div' : 'a'
            return (
              <Reveal as="li" key={item.slug} i={i} style={{ '--accent': item.accent }}>
                <Tag
                  className="member glow"
                  href={current ? undefined : sibling(item, '/')}
                  aria-current={current ? 'true' : undefined}
                  onClick={current ? undefined : event => leave(event, item)}
                >
                  <div className="member-art">
                    <img src={`${base}/art/${item.kind}.webp`} alt="" width="1200" height="960" loading="lazy" decoding="async" />
                  </div>
                  <div className="member-head">
                    <span className="member-no">{item.stage}</span>
                    <Mark kind={item.kind} size={22} />
                    <span className="member-state">{current ? 'you are here' : 'open'}</span>
                  </div>
                  <h3 className="member-name">{item.short}</h3>
                  <p className="member-line">{item.line}</p>
                  <p className="member-plus">{i === 0 ? 'The base of the family' : `Everything in ${family[i - 1].short}, plus`}</p>
                  <ul className="member-list">
                    {item.carries.map(line => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <span className="member-go">
                    {current ? 'This site' : `Go to ${item.short}`}
                    {!current && <span className="arrow">→</span>}
                  </span>
                </Tag>
              </Reveal>
            )
          })}
        </ol>
      </div>
    </Scene>
  )
}

// ---------- the last screen ----------

function Final({ site, copy }) {
  const stage = useStage()
  const seconds = useClock()
  const { final, hero } = copy
  return (
    <Scene className="final" form={site.form} params={hero.params} view={{ x: 0, y: 0.5, scale: 0.42, spin: 0.16, ...final.view }} narrow={{ scale: 0.46, ...final.narrow }} data-label="Start">
      <div className="final-in">
        <div className="final-place" data-place="" aria-hidden="true" />
        <p className="eyebrow">{final.eyebrow}</p>
        <Kinetic className="display final-title">{final.title}</Kinetic>
        <Reveal as="p" className="lead" i={2}>
          You have been here for <b className="mono accent">{clock(seconds)}</b>. {final.lead}
        </Reveal>
        <Reveal className="hero-actions" i={3}>
          <a
            className="btn btn-primary"
            href={site.generate}
            target="_blank"
            rel="noreferrer"
            onPointerEnter={() => stage.params(hero.over)}
            onPointerLeave={() => stage.params(hero.params)}
            onFocus={() => stage.params(hero.over)}
            onBlur={() => stage.params(hero.params)}
          >
            Use this template
            <span className="slot" />
          </a>
          <Link className="btn btn-ghost" href="/docs/">
            Read the quick start <span className="arrow">→</span>
          </Link>
        </Reveal>
      </div>
    </Scene>
  )
}

// ---------- the instruments at the edges of the screen ----------

function Hud() {
  const stage = useStage()
  const seconds = useClock()
  const [marks, setMarks] = useState([])
  const [at, setAt] = useState(0)
  useEffect(() => {
    const list = [...document.querySelectorAll('main .scene[data-label]')]
    setMarks(list.map(el => el.dataset.label))
    let frame = 0
    const follow = () => {
      const index = list.indexOf(stage.active?.el)
      if (index >= 0) setAt(index)
      frame = requestAnimationFrame(follow)
    }
    frame = requestAnimationFrame(follow)
    return () => cancelAnimationFrame(frame)
  }, [stage])
  const go = index => document.querySelectorAll('main .scene[data-label]')[index]?.scrollIntoView({ behavior: 'smooth' })
  return (
    <div className="hud" aria-hidden="true">
      <span className="hud-clock">
        T+{clock(seconds)}
      </span>
      <span className="hud-section">
        <b>{String(at + 1).padStart(2, '0')}</b>/{String(marks.length).padStart(2, '0')} {marks[at]}
      </span>
      <span className="hud-ticks">
        {marks.map((label, i) => (
          <button key={`${label}-${i}`} type="button" tabIndex={-1} data-on={i === at ? '' : undefined} onClick={() => go(i)} title={label} />
        ))}
      </span>
    </div>
  )
}

export function Landing({ site, copy, latest, children }) {
  return (
    <>
      <Stage />
      <main id="content" className="landing">
        <Hero site={site} copy={copy} latest={latest} />
        <Chores site={site} copy={copy} />
        <Box copy={copy} />
        <Run copy={copy} />
        {copy.reach && <Reach site={site} copy={copy} latest={latest} />}
        <Domain copy={copy}>{children}</Domain>
        <Agents site={site} copy={copy} />
        <Lineup site={site} copy={copy} />
        <Final site={site} copy={copy} />
        <Hud />
      </main>
    </>
  )
}
