// What Markdown turns into on the pages of the documentation and of the releases.
import Link from 'next/link'
import { cache } from 'react'
import { withGitHubAlert } from 'nextra/components'
import { Pinned, Release } from './commands/pinned.jsx'
import { copyName, markContinued, textOf } from './commands/text.mjs'
import { CodeBlock, TabsBox } from './mdx.client.jsx'

const base = process.env.BASE_PATH || ''
const external = href => /^(https?:)?\/\//.test(href) || href.startsWith('mailto:')

function Anchor({ href = '', children, ...props }) {
  if (href.startsWith('#')) return <a href={href} {...props}>{children}</a>
  if (external(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" {...props}>
        {children}
      </a>
    )
  }
  return (
    <Link href={href} {...props}>
      {children}
    </Link>
  )
}

const heading = Tag =>
  function Heading({ id, children, ...props }) {
    return (
      <Tag id={id} {...props}>
        {children}
        {id && (
          <a href={`#${id}`} className="hash" aria-label="A link to this section">
            #
          </a>
        )}
      </Tag>
    )
  }

const LABELS = { info: 'Note', tip: 'Tip', warning: 'Careful', agent: 'For an agent' }

export function Callout({ type = 'info', children }) {
  const kind = type in LABELS ? type : 'info'
  return (
    <aside className="callout" data-type={kind}>
      <span className="callout-label">{LABELS[kind]}</span>
      <div>{children}</div>
    </aside>
  )
}

const ALERTS = { note: 'info', tip: 'tip', important: 'info', warning: 'warning', caution: 'warning' }
const Blockquote = withGitHubAlert(
  ({ type, children }) => <Callout type={ALERTS[type]}>{children.slice(1)}</Callout>,
  props => <blockquote {...props} />,
)

// A procedure: every third-level heading inside is a numbered step.
export function Steps({ children }) {
  return <div className="steps">{children}</div>
}

export function Tabs({ items = [], children }) {
  return <TabsBox items={items}>{children}</TabsBox>
}

export function Tab({ children }) {
  return <div className="tab">{children}</div>
}

export function Cards({ children }) {
  return <div className="cards">{children}</div>
}

export function Card({ title, href = '', children }) {
  return (
    <Anchor href={href} className="card glow">
      <b>
        {title}
        <span className="arrow">{external(href) ? '↗' : '→'}</span>
      </b>
      {children && <span>{children}</span>}
    </Anchor>
  )
}

const SHELL = new Set(['sh', 'shell', 'bash', 'zsh', 'console'])

// The names of the copy buttons a page has given out, so that a block that starts
// like another one gets a name of its own: one map for each page that renders.
const named = cache(() => new Map())

function uniqueName(text) {
  const names = named()
  const name = copyName(text)
  const count = (names.get(name) || 0) + 1
  names.set(name, count)
  return count > 1 ? `${name}, block ${count}` : name
}

function Pre({ children, 'data-language': language, 'data-filename': filename, 'data-copy': _copy, 'data-word-wrap': _wrap, 'data-pagefind-ignore': _ignore, icon: _icon, ...props }) {
  return (
    <CodeBlock language={language} filename={filename} name={uniqueName(textOf(children))}>
      <pre {...props}>{SHELL.has(language) ? markContinued(children) : children}</pre>
    </CodeBlock>
  )
}

function Image({ src, alt = '', ...props }) {
  const path = typeof src === 'string' ? src : src?.src
  const file = path?.startsWith('/') && !path.startsWith(base) ? `${base}${path}` : path
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={file} alt={alt} loading="lazy" {...props} />
}

export const components = {
  a: Anchor,
  h2: heading('h2'),
  h3: heading('h3'),
  h4: heading('h4'),
  pre: Pre,
  img: Image,
  blockquote: Blockquote,
  table: props => (
    <div className="table">
      <table {...props} />
    </div>
  ),
  Callout,
  Steps,
  Tabs,
  Tab,
  Cards,
  Card,
  Pinned,
  Release,
}
