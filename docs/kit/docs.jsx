// The onboarding half of a site: the pages of the documentation and the releases.
// Both stand in the same shell: the navigation of the section on the left, the
// page in the middle, its contents on the right.
import Link from 'next/link'
import { ViewTransition } from 'react'
import { Progress, SideNav, Toc } from './mdx.client.jsx'
import { Kinetic, Reveal } from './motion.jsx'
import { historical } from './agents/words.mjs'
import { Callout } from './mdx.jsx'
import { newest } from './releases.mjs'

const pad = value => String(value).padStart(2, '0')

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// 2026-12-10 → 10 December 2026
function day(date) {
  const [year, month, number] = (date || '').split('-').map(Number)
  return year ? `${number} ${MONTHS[month - 1]} ${year}` : null
}

// The navigation stays in place while the pages change beside it.
export function Shell({ groups, label, numbered = false, children }) {
  return (
    <main id="content" className="shell">
      <Progress />
      <aside className="side">
        <SideNav groups={groups} label={label} numbered={numbered} />
      </aside>
      <ViewTransition default="page">{children}</ViewTransition>
    </main>
  )
}

function Pager({ prev, next, back = 'Previous', forth = 'Next' }) {
  if (!prev && !next) return null
  return (
    <nav className="pager" aria-label="Pages beside this one">
      {prev ? (
        <Link href={prev.href} className="pager-link glow" data-way="back">
          <span>
            <span className="arrow">←</span> {back}
          </span>
          <b>{prev.title}</b>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={next.href} className="pager-link glow" data-way="forth">
          <span>
            {forth} <span className="arrow">→</span>
          </span>
          <b>{next.title}</b>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}

// A page of the documentation.
export function Doc({ site, groups, here, metadata, toc, children }) {
  const pages = groups.flatMap(group => group.items.map(item => ({ ...item, group: group.title })))
  const at = pages.findIndex(page => page.href === here)
  const page = pages[at]
  const minutes = Math.max(1, Math.round(metadata.readingTime?.minutes || 1))
  return (
    <div className="doc">
      <article className="doc-main">
        <header className="doc-head">
          {page && (
            <p className="eyebrow">
              {page.group}
              <span>
                <b>{pad(at + 1)}</b>/{pad(pages.length)}
              </span>
            </p>
          )}
          <h1 className="title">{metadata.title}</h1>
          {metadata.description && <p className="lead">{metadata.description}</p>}
          <p className="doc-meta">
            <span>{minutes} min read</span>
            {metadata.filePath && (
              <a href={`${site.github}/blob/HEAD/docs/${metadata.filePath}`} target="_blank" rel="noreferrer">
                Source of this page <span className="arrow">↗</span>
              </a>
            )}
          </p>
        </header>
        <div className="prose">{children}</div>
        <Pager prev={pages[at - 1]} next={pages[at + 1]} />
      </article>
      <aside className="doc-toc">
        <Toc items={toc} />
      </aside>
    </div>
  )
}

export function releaseNav(releases) {
  return [
    {
      title: 'Releases',
      items: [
        { title: 'All releases', href: '/changelog/' },
        ...releases.map(release => ({ title: release.version, href: `/changelog/${release.version}/`, badge: release.version === newest(releases) ? 'latest' : undefined })),
      ],
    },
  ]
}

// The note of one release. Its own first heading is the head of the page. The
// note is a record of its day: a notice above it leads to how a project starts
// now. The links to GitHub are given only for tags the build has.
export function Note({ site, release, releases, start, toc, children }) {
  const at = releases.findIndex(item => item.version === release.version)
  const older = releases[at + 1]
  const notice = historical(release.version, start)
  const link = item => item && { href: `/changelog/${item.version}/`, title: `${item.version} — ${item.slogan}` }
  const date = day(release.date)
  return (
    <div className="doc">
      <article className="doc-main">
        <header className="doc-head note-head">
          <p className="eyebrow">
            Release
            {date && (
              <span>
                <time dateTime={release.date}>{date}</time>
              </span>
            )}
            {release.version === newest(releases) && <b>latest</b>}
          </p>
          <h1>
            <span className="note-version">{release.version}</span>{' '}
            <span className="title">{release.slogan}</span>
          </h1>
          {release.date && (
            <p className="doc-meta">
              <a href={`${site.github}/releases/tag/${release.version}`} target="_blank" rel="noreferrer">
                GitHub release <span className="arrow">↗</span>
              </a>
              {older?.date && (
                <a href={`${site.github}/compare/${older.version}...${release.version}`} target="_blank" rel="noreferrer">
                  Changes since {older.version} <span className="arrow">↗</span>
                </a>
              )}
            </p>
          )}
        </header>
        <div className="prose">
          <Callout type="info">
            {notice.before}
            {start && <Link href={start.href}>{notice.title}</Link>}
            {notice.after}
          </Callout>
          {children}
        </div>
        <Pager prev={link(releases[at + 1])} next={link(releases[at - 1])} back="Older" forth="Newer" />
      </article>
      <aside className="doc-toc">
        <Toc items={toc} />
      </aside>
    </div>
  )
}

// Every release of the project, newest first: a stack that grows by a block a tag.
export function Releases({ site, releases }) {
  return (
    <main id="content" className="releases">
      <header className="releases-head">
        <Reveal as="p" className="eyebrow" now>
          Releases
          <span>
            <b>{pad(releases.length)}</b> so far
          </span>
        </Reveal>
        <Kinetic as="h1" className="display">
          {'Every tag,\naccounted for.'}
        </Kinetic>
        <Reveal as="p" className="lead" i={3} now>
          A release of {site.name} is a signed tag with a note written for the people who use the template. The newest is first.
        </Reveal>
      </header>
      <ol className="releases-list" reversed>
        {releases.map((release, i) => (
          <Reveal as="li" key={release.version} className="release" i={i} data-latest={release.version === newest(releases) ? '' : undefined}>
            <div className="release-mark" aria-hidden="true">
              <i />
            </div>
            <Link href={`/changelog/${release.version}/`} className="release-card glow">
              <p className="release-meta">
                <span className="release-version">{release.version}</span>
                {release.version === newest(releases) && <span className="chip chip-accent">latest</span>}
                {day(release.date) && <time dateTime={release.date}>{day(release.date)}</time>}
              </p>
              <h2 className="heading">{release.slogan}</h2>
              {release.description && <p className="release-text">{release.description}</p>}
              {release.sections.length > 0 && (
                <ul className="release-sections">
                  {release.sections.map(section => (
                    <li key={section}>{section}</li>
                  ))}
                </ul>
              )}
              <span className="release-go">
                Read the note <span className="arrow">→</span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ol>
    </main>
  )
}
