'use client'

// The page for an address that is not there: the object of the site, half built.
import Link from 'next/link'
import { Kinetic, Reveal } from './motion.jsx'
import { Scene, Stage } from './stage.jsx'

export function Missing({ site }) {
  return (
    <>
      <Stage />
      <main id="content" className="landing">
        <Scene className="missing" form={site.form} params={{ built: 0.46, yours: 1, steady: true }} view={{ x: 0.25, y: 0, scale: 0.84 }} narrow={{ x: 0, y: 0.26, scale: 0.5, opacity: 0.5 }} stagger={0.9}>
          <div className="missing-in haze">
            <Reveal as="p" className="eyebrow" now>
              Error <b>404</b>
            </Reveal>
            <Kinetic as="h1" className="display">
              {'This block\nis missing.'}
            </Kinetic>
            <Reveal as="p" className="lead" i={3} now>
              There is no page at this address. Everything else of the template is where it should be.
            </Reveal>
            <Reveal className="hero-actions" i={4} now>
              <Link className="btn btn-primary" href="/">
                Back to the start
                <span className="slot" />
              </Link>
              <Link className="btn btn-ghost" href="/docs/">
                Quick start <span className="arrow">→</span>
              </Link>
            </Reveal>
          </div>
        </Scene>
      </main>
    </>
  )
}
