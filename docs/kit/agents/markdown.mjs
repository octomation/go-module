// The body of a page as plain Markdown for an agent: the MDX of the documentation
// or the Markdown of a release note, with the components turned into Markdown, the
// imports dropped and the links of the site made absolute.
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import { parse as parseYaml } from 'yaml'
import { siteUrl } from '../../site.mjs'
import { pin, releaseText } from '../commands/text.mjs'
import { latestStable } from '../releases.mjs'
import { CHOOSE, repoFile, STOP_HEAD } from './words.mjs'

// The languages a code block of the site marks as a terminal, see kit/mdx.client.jsx.
export const SHELL = new Set(['sh', 'shell', 'bash', 'zsh', 'console'])

// The labels of a callout, as kit/mdx.jsx shows them.
const LABELS = { info: 'Note', tip: 'Tip', warning: 'Careful', agent: 'For an agent' }

// Front matter and body of a source file.
export function split(text) {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text)
  return { front: (match && parseYaml(match[1])) || {}, body: match ? text.slice(match[0].length) : text }
}

// A path of the site to the address of its twin: /docs/ci/#jobs → …/docs/ci/index.md#jobs.
// A file of the site keeps its own name.
export function twinUrl(href) {
  const [path, hash = ''] = href.split('#')
  const rel = path.replace(/^\//, '')
  const tail = hash ? `#${hash}` : ''
  if (!rel || rel.endsWith('/')) return `${siteUrl}${rel}index.md${tail}`
  return `${siteUrl}${rel}${tail}`
}

const local = href => typeof href === 'string' && href.startsWith('/') && !href.startsWith('//')

const attr = (node, name) => node.attributes?.find(item => item.name === name)

function attrValue(node, name) {
  const found = attr(node, name)
  if (!found) return undefined
  if (typeof found.value === 'string') return found.value
  const expression = found.value?.data?.estree?.body?.[0]?.expression
  if (expression?.type === 'ArrayExpression') return expression.elements.map(item => item?.value)
  if (expression?.type === 'Literal') return expression.value
  return undefined
}

const PHRASING = new Set(['text', 'inlineCode', 'emphasis', 'strong', 'delete', 'link', 'linkReference', 'image', 'break', 'html', 'mdxJsxTextElement', 'mdxTextExpression'])

// Children of a component as blocks: a component written on one line holds phrasing.
function blocks(children) {
  const out = []
  let run = []
  const flush = () => run.length && (out.push({ type: 'paragraph', children: run }), (run = []))
  for (const child of children) {
    if (PHRASING.has(child.type)) run.push(child)
    else flush(), out.push(child)
  }
  flush()
  return out
}

const text = value => ({ type: 'text', value })
const paragraph = (...children) => ({ type: 'paragraph', children })
const cell = value => ({ type: 'tableCell', children: inline(value) })

// A string with `code` in it as phrasing nodes.
function inline(value) {
  return String(value)
    .split(/(`[^`]*`)/)
    .filter(Boolean)
    .map(part => (part.startsWith('`') ? { type: 'inlineCode', value: part.slice(1, -1) } : text(part)))
}

// The rules of a page as a table, the way the page shows them.
export function stopTable(rules = []) {
  return {
    type: 'table',
    align: [null, null],
    children: [
      { type: 'tableRow', children: STOP_HEAD.map(cell) },
      ...rules.map(rule => ({ type: 'tableRow', children: [cell(rule.condition), cell(rule.action)] })),
    ],
  }
}

function component(node, front) {
  const kids = () => transform(node.children || [], front)
  switch (node.name) {
    case 'Callout': {
      const label = LABELS[attrValue(node, 'type')] || LABELS.info
      const body = blocks(kids())
      const first = body[0]?.type === 'paragraph' ? body[0] : (body.unshift(paragraph()), body[0])
      first.children.unshift({ type: 'strong', children: [text(`${label}:`)] }, text(' '))
      return [{ type: 'blockquote', children: body }]
    }
    case 'Tabs': {
      const items = attrValue(node, 'items') || []
      const tabs = (node.children || []).filter(child => child.name === 'Tab')
      const labels = tabs.map((_, i) => items[i] || `Tab ${i + 1}`)
      // each code block remembers its tab: the tabs are ways to choose from, not steps
      const mark = (nodes, tab) => nodes.forEach(child => (child.type === 'code' ? (child.data = { ...child.data, tab, tabs: labels }) : mark(child.children || [], tab)))
      return [
        paragraph(text(`${CHOOSE} ${labels.join(', ')}.`)),
        ...tabs.flatMap((tab, i) => {
          const body = blocks(transform(tab.children || [], front))
          mark(body, labels[i])
          return [paragraph({ type: 'strong', children: [text(labels[i])] }), ...body]
        }),
      ]
    }
    case 'Cards': {
      const cards = (node.children || []).flatMap(child => (child.type === 'paragraph' ? child.children : [child])).filter(child => child.name === 'Card')
      return [
        {
          type: 'list',
          ordered: false,
          spread: false,
          children: cards.map(card => {
            const href = attrValue(card, 'href') || ''
            const label = transform(card.children || [], front).flatMap(child => (child.type === 'paragraph' ? child.children : [child]))
            const link = { type: 'link', url: local(href) ? twinUrl(href) : href, children: [text(attrValue(card, 'title') || href)] }
            return { type: 'listItem', spread: false, children: [paragraph(link, ...(label.length ? [text(': '), ...label] : []))] }
          }),
        },
      ]
    }
    case 'Pinned':
      // every vX.Y.Z inside is the newest stable release, as kit/commands/pinned.jsx shows it
      return pinNodes(node.type === 'mdxJsxTextElement' ? kids() : blocks(kids()), latestStable()?.version)
    case 'Release':
      return [text(releaseText(latestStable()?.version))]
    case 'StopIf':
      return [stopTable(front.stop_if)]
    case 'RepoFile': {
      const path = attrValue(node, 'path') || ''
      return [{ type: 'link', url: repoFile(path), children: [{ type: 'inlineCode', value: path }] }]
    }
    default:
      // a component the twin cannot write would drop what it shows: stop the build
      if (!node.children?.length) throw new Error(`${front.__source || 'a page'}: <${node.name || 'fragment'} /> has no Markdown form; teach kit/agents/markdown.mjs to write it`)
      return node.type === 'mdxJsxTextElement' ? kids() : blocks(kids())
  }
}

// The words and the code of a tree, with vX.Y.Z put to the version.
function pinNodes(nodes, version) {
  for (const node of nodes) {
    if (typeof node.value === 'string') node.value = pin(node.value, version)
    if (node.children) pinNodes(node.children, version)
  }
  return nodes
}

// An expression of MDX the twin may drop: a comment, {/* … */}.
const comment = node => /^\s*\/\*[\s\S]*\*\/\s*$/.test(node.value || '')

function transform(nodes, front) {
  const out = []
  for (const node of nodes) {
    if (node.type === 'mdxjsEsm' || node.type === 'yaml') continue
    if (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') {
      if (comment(node)) continue
      throw new Error(`${front.__source || 'a page'}: the expression {${node.value}} has no Markdown form; write its value into the page`)
    }
    if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
      out.push(...component(node, front))
      continue
    }
    if ((node.type === 'link' || node.type === 'image' || node.type === 'definition') && local(node.url)) {
      node.url = node.type === 'link' || node.type === 'definition' ? twinUrl(node.url) : `${siteUrl}${node.url.slice(1)}`
    }
    if (node.type === 'code') node.meta = null
    if (node.children) node.children = transform(node.children, front)
    out.push(node)
  }
  return out
}

const parser = mdx => (mdx ? unified().use(remarkParse).use(remarkMdx).use(remarkGfm) : unified().use(remarkParse).use(remarkGfm))
const printer = unified().use(remarkGfm, { tablePipeAlign: false }).use(remarkStringify, { bullet: '-', fences: true, rule: '-', emphasis: '_', listItemIndent: 'one' })

// The tree of a body, for the facts that come from it: the shell commands, the headings.
export function tree(body, { mdx = true } = {}) {
  return parser(mdx).parse(body)
}

// The tree of a body with its components written as Markdown; dropHeading removes
// its first H1, which the twin writes itself.
function convert(body, { mdx = true, front = {}, dropHeading = false, source } = {}) {
  const root = tree(body, { mdx })
  if (dropHeading) {
    const at = root.children.findIndex(node => node.type === 'heading' && node.depth === 1)
    if (at !== -1) root.children.splice(at, 1)
  }
  root.children = transform(root.children, { ...front, __source: source })
  return root
}

// Markdown of the body of a source file.
export const toMarkdown = (body, options) => printer.stringify(convert(body, options)).trim()

// Markdown of a tree built by hand, such as a table of rules.
export const stringify = nodes => printer.stringify({ type: 'root', children: nodes }).trim()

// The shell commands of a body: one entry per code block, as the page shows it,
// pinned where the page pins it. A chain of lines joined by a trailing \, && or |
// is part of its block, so it stays one command. Each names its section, the
// heading above it, and its tab with the other tabs when it is one of the ways
// to choose from.
export function commandsOf(body, options) {
  const found = []
  let section = ''
  const textOf = node => (node.type === 'text' || node.type === 'inlineCode' ? node.value : (node.children || []).map(textOf).join(''))
  const walk = node => {
    if (node.type === 'heading' && node.depth > 1) section = textOf(node)
    if (node.type === 'code' && SHELL.has(node.lang)) {
      found.push({ run: node.value.trim(), ...(section && { section }), ...(node.data?.tab && { tab: node.data.tab, tabs: node.data.tabs }) })
    }
    node.children?.forEach(walk)
  }
  walk(convert(body, options))
  return found
}

// The second-level headings of a body, as plain text.
export function sectionsOf(body, { mdx = true } = {}) {
  const textOf = node => (node.type === 'text' || node.type === 'inlineCode' ? node.value : (node.children || []).map(textOf).join(''))
  return tree(body, { mdx })
    .children.filter(node => node.type === 'heading' && node.depth === 2)
    .map(textOf)
}
