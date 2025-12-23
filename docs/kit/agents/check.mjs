// The check of the agent surface of a static export. It runs after `next build`
// with TARGET=static (bin/lib/docs/docs.bash) and fails the build when:
//
//   - a page has no Markdown twin (index.md) or no record (index.json), or its head
//     does not name them and llms.txt;
//   - a record does not follow its published schema;
//   - the HTML, the twin and the record disagree on a fact: the title, the
//     description, the commands, the version, the stop rules;
//   - a local link of a page or of a twin, or a link of llms.txt, leads nowhere,
//     or to an anchor the target page does not have.
//
// Usage: SITE_URL=https://owner.github.io/repo/ BASE_PATH=/repo node kit/agents/check.mjs [dist]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { CHOOSE, plain, STOP_HEAD } from './words.mjs'

const dist = process.argv[2] || 'dist'
const siteUrl = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/*$/, '/')
const base = (process.env.BASE_PATH || '').replace(/\/$/, '')
const origin = new URL(siteUrl).origin
// the schema every record names, see kit/agents/render.mjs
const SCHEMA = `${siteUrl}schema/page.v1.json`
// the feed of the releases, named in the head of the home page and of the releases
const FEED = `${siteUrl}changelog/feed.xml`

const errors = []
const fail = (where, message) => {
  errors.push(`${where}: ${message}`)
}

// ---------------------------------------------------------------- reading

const read = file => readFileSync(join(dist, file), 'utf8')

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decode = text =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? all
    return String.fromCodePoint(code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10))
  })
const squash = text => text.replace(/\s+/g, ' ').trim()
// The text of a line of Markdown without its inline marks: code, emphasis,
// links and escapes, as a section of a record names a heading.
const inline = text =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(`+)(.*?)\1/g, (_, ticks, code) => code.trim())
    .replace(/(\*\*|__|\*|_|~~)(?=\S)(.+?)(?<=\S)\1/g, '$2')
    .replace(/\\([\\`*_{}\[\]()#+\-.!|<>~])/g, '$1')
// A heading as text to compare: smartypants turns dashes and quotes of plain
// text into typographic marks in the HTML, code keeps them as they are, so both
// sides fold them alike.
const headingKey = text => squash(text).replace(/\u2014|\u2013|-{2,3}/g, '—').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
const textOf = html => squash(decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, '')))
const attrs = tag => Object.fromEntries([...tag.matchAll(/([a-zA-Z-:]+)(?:="([^"]*)")?/g)].slice(1).map(([, name, value = '']) => [name.toLowerCase(), decode(value)]))
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(match => attrs(match[0]))
const ids = html => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(match => decode(match[1])))

// The pages of the export: every index.html but the error pages and the assets.
function pages(dir = '') {
  const out = []
  for (const name of readdirSync(join(dist, dir))) {
    const rel = dir ? `${dir}/${name}` : name
    if (statSync(join(dist, rel)).isDirectory()) {
      if (!['_next', '404', '_not-found', 'schema'].includes(rel)) out.push(...pages(rel))
    } else if (name === 'index.html') out.push(dir ? `${dir}/` : '')
  }
  return out
}

// A link to the path of a file in the export, or null for a link outside the site.
function target(href, from) {
  let url
  try {
    url = new URL(href, `${siteUrl}${from}`)
  } catch {
    return null
  }
  if (url.origin !== origin) return null
  let path = decodeURIComponent(url.pathname)
  const prefix = new URL(siteUrl).pathname
  if (!path.startsWith(prefix)) {
    // a root-relative link written with the base path, as Next writes them
    if (base && path.startsWith(`${base}/`)) path = path.slice(base.length)
    // another project on the same host, such as owner.github.io/other/
    else return null
  } else path = `/${path.slice(prefix.length)}`
  return { path: path.slice(1), hash: decodeURIComponent(url.hash.slice(1)) }
}

// The file a path of the site is served from, the way GitHub Pages resolves it.
function file(path) {
  const candidates = path === '' || path.endsWith('/') ? [`${path}index.html`] : [path, `${path}.html`, `${path}/index.html`]
  return candidates.find(item => existsSync(join(dist, item)) && statSync(join(dist, item)).isFile()) || null
}

const htmlCache = new Map()
const htmlOf = path => {
  if (!htmlCache.has(path)) htmlCache.set(path, existsSync(join(dist, path)) ? read(path) : '')
  return htmlCache.get(path)
}

let checked = 0

// A local link must lead to a file of the export, and its anchor to an id there.
function follow(href, from, where) {
  const to = target(href, from)
  if (!to) return
  checked++
  const found = file(to.path)
  if (!found) return fail(where, `${href} leads to no file`)
  if (!to.hash) return
  // an anchor of a twin is the anchor of its page
  const page = found.endsWith('index.md') ? found.replace(/index\.md$/, 'index.html') : found
  if (page.endsWith('.html') && !ids(htmlOf(page)).has(to.hash)) fail(where, `${href}: no #${to.hash} on the page`)
}

// ---------------------------------------------------------------- the schema
// The part of JSON Schema the record uses: type, const, enum, required, properties,
// additionalProperties, items, oneOf, allOf, if and then, $ref to $defs, pattern,
// minLength.

const fits = (value, schema, root, at) => {
  const sub = []
  validate(value, schema, root, at, sub)
  return !sub.length
}

function validate(value, schema, root, at, out) {
  if (schema.$ref) return validate(value, root.$defs[schema.$ref.replace('#/$defs/', '')], root, at, out)
  for (const part of schema.allOf || []) validate(value, part, root, at, out)
  if (schema.if && fits(value, schema.if, root, at) && schema.then) validate(value, schema.then, root, at, out)
  if (schema.oneOf) {
    const count = schema.oneOf.filter(option => fits(value, option, root, at)).length
    if (count !== 1) out.push(`${at}: fits ${count} of the options of oneOf`)
    return
  }
  const kind = value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value
  if (schema.type) {
    const types = [].concat(schema.type)
    if (!types.includes(kind) && !(kind === 'integer' && types.includes('number'))) return out.push(`${at}: ${kind} is not ${types.join(' or ')}`)
  }
  if ('const' in schema && value !== schema.const) out.push(`${at}: ${JSON.stringify(value)} is not ${JSON.stringify(schema.const)}`)
  if (schema.enum && !schema.enum.includes(value)) out.push(`${at}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`)
  if (kind === 'string') {
    if (schema.minLength && value.length < schema.minLength) out.push(`${at}: shorter than ${schema.minLength}`)
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) out.push(`${at}: does not match ${schema.pattern}`)
  }
  if (kind === 'object') {
    for (const name of schema.required || []) if (!(name in value)) out.push(`${at}: no ${name}`)
    for (const [name, item] of Object.entries(value)) {
      const sub = schema.properties?.[name] ?? schema.additionalProperties
      if (sub === false) out.push(`${at}: ${name} is not allowed`)
      else if (sub && sub !== true) validate(item, sub, root, `${at}.${name}`, out)
    }
  }
  if (kind === 'array' && schema.items) value.forEach((item, i) => validate(item, schema.items, root, `${at}[${i}]`, out))
}

// ---------------------------------------------------------------- the pages

const schemas = new Map()
function schemaAt(url, where) {
  if (url !== SCHEMA) return fail(where, `$schema is ${url || 'missing'}, not ${SCHEMA}`)
  const to = target(url, '')
  const found = to && file(to.path)
  if (!found) return fail(where, `$schema ${url} is not published by the site`)
  if (!schemas.has(found)) schemas.set(found, JSON.parse(read(found)))
  return schemas.get(found)
}

// The shell commands a page shows: the code blocks the kit marks as a terminal.
const shellBlocks = html => [...html.matchAll(/<figure class="code" data-shell=""[\s\S]*?<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(match => decode(match[1].replace(/<[^>]+>/g, '')).trim())
// The code blocks of a twin, wherever they stand: in a quote or a list too. Lines
// are compared without their indentation.
const lines = text => text.split('\n').map(line => line.trim()).join('\n').trim()
const fences = md =>
  [...md.split('\n').map(line => line.replace(/^\s*(?:>\s?)*\s*/, '')).join('\n').matchAll(/^```[^\n]*\n([\s\S]*?)\n```$/gm)].map(match => lines(match[1]))
// The shell blocks of a twin, in order.
const SHELL_LANGS = new Set(['sh', 'shell', 'bash', 'zsh', 'console'])
const shellFences = md =>
  [...md.split('\n').map(line => line.replace(/^\s*(?:>\s?)*\s*/, '')).join('\n').matchAll(/^```([^\n]*)\n([\s\S]*?)\n```$/gm)].filter(match => SHELL_LANGS.has(match[1].trim())).map(match => lines(match[2]))
// The rows of the table of stop rules: in the HTML and in a twin.
const stopRows = html => {
  const table = [...html.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(match => match[0]).find(item => textOf(/<th\b[^>]*>([\s\S]*?)<\/th>/.exec(item)?.[1] || '') === STOP_HEAD[0])
  if (!table) return null
  return [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(row => [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(cell => textOf(cell[1]))).filter(row => row.length)
}
const mdStopRows = md => {
  const all = md.split('\n')
  const at = all.findIndex(line => /^\|/.test(line) && line.split('|').map(cell => cell.trim()).filter(Boolean)[0] === STOP_HEAD[0])
  if (at === -1) return null
  const rows = []
  for (const line of all.slice(at + 2)) {
    if (!line.startsWith('|')) break
    rows.push(line.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => squash(plain(cell.replace(/\\([|\\`*_[\]<>#])/g, '$1')))))
  }
  return rows
}
const ruleRows = rules => (rules || []).map(rule => [squash(plain(rule.condition)), squash(plain(rule.action))])
const KIND = path => (path === '' ? 'home' : path === 'changelog/' ? 'releases' : path.startsWith('changelog/') ? 'release' : 'doc')
// The links of Markdown: [text](url) and bare addresses, outside code.
const mdLinks = md => {
  const prose = md.replace(/^```[\s\S]*?^```$/gm, '').replace(/`[^`\n]*`/g, '')
  const bare = [...prose.matchAll(/(?<!\]\()\bhttps?:\/\/[^\s)>\]]+/g)].map(match => match[0].replace(/[.,;:]+$/, ''))
  return [...[...prose.matchAll(/\]\((\S+?)\)/g)].map(match => match[1]), ...bare]
}
const sameList = (a, b) => a.length === b.length && a.every((item, i) => item === b[i])

function checkPage(path) {
  const where = `/${path}`
  const html = htmlOf(`${path}index.html`)
  const url = `${siteUrl}${path}`

  // the head names the twins and the index of the site
  const links = tags(html.slice(0, html.indexOf('</head>')), 'link')
  const alternate = type => links.find(link => link.rel === 'alternate' && link.type === type)?.href
  if (links.find(link => link.rel === 'canonical')?.href !== url) fail(where, `canonical is not ${url}`)
  if (alternate('text/markdown') !== `${url}index.md`) fail(where, 'no rel=alternate text/markdown to its index.md')
  if (alternate('application/json') !== `${url}index.json`) fail(where, 'no rel=alternate application/json to its index.json')
  if (links.find(link => link.rel === 'describedby')?.href !== `${siteUrl}llms.txt`) fail(where, 'no rel=describedby to llms.txt')
  if ((path === '' || path === 'changelog/') && alternate('application/atom+xml') !== FEED) fail(where, `no rel=alternate application/atom+xml to ${FEED}`)
  for (const link of links.filter(item => ['alternate', 'describedby', 'canonical'].includes(item.rel))) follow(link.href, path, `${where} <link rel=${link.rel}>`)

  if (!file(`${path}index.md`) || !file(`${path}index.json`)) return fail(where, 'no index.md or index.json next to the page')
  const md = read(`${path}index.md`)
  let record
  try {
    record = JSON.parse(read(`${path}index.json`))
  } catch (error) {
    return fail(`${where}index.json`, `not JSON: ${error.message}`)
  }

  // the record follows its schema
  const schema = schemaAt(record.$schema || '', `${where}index.json`)
  if (schema) {
    const problems = []
    validate(record, schema, schema, 'record', problems)
    problems.forEach(problem => fail(`${where}index.json`, problem))
  }
  if (record.url !== url || record.markdown !== `${url}index.md`) fail(`${where}index.json`, 'url or markdown is not the address of the page')
  if (record.kind !== KIND(path)) fail(`${where}index.json`, `kind is ${record.kind}, the page is a ${KIND(path)}`)

  // the same facts in the HTML, the twin and the record
  const title = decode(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] || '')
  if (title !== record.title && title !== `${record.title} · ${record.site?.name}`) fail(where, `<title> "${title}" is not the title of the record, "${record.title}"`)
  const description = squash(tags(html, 'meta').find(meta => meta.name === 'description')?.content || '')
  if (description !== squash(record.description)) fail(where, 'the meta description is not the description of the record')
  if (md.split('\n')[0] !== `# ${record.title}`) fail(`${where}index.md`, `the first line is not "# ${record.title}"`)
  if (record.description && !squash(md).includes(`> ${squash(record.description)}`)) fail(`${where}index.md`, 'the twin does not quote the description')
  const text = textOf(html.slice(html.indexOf('<body')))
  // the heading of a page of the documentation is its title; the heading of the
  // home page reads as the title too, name — slogan
  if (record.kind === 'doc' || record.kind === 'home') {
    const h1 = textOf(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] || '')
    if (h1 !== squash(record.title)) fail(where, `H1 "${h1}" is not the title of the record`)
  }

  const shown = shellBlocks(html)
  const written = fences(md)
  // the schema has refused a command that is not a record; keep comparing the rest
  record.commands = (record.commands || []).map(command => (typeof command === 'object' && command ? command : { run: String(command) }))
  const runs = record.commands.map(command => command.run)
  if (record.kind === 'home') {
    // the landing shows its commands in its own components: each is in its text
    // a scene that plays after the first one (the tag after the push) is in the
    // props the page hydrates from, not yet in its text
    const props = decode(html).replace(/\\"/g, '"')
    for (const command of runs) if (!text.includes(squash(command)) && !props.includes(command)) fail(where, `the command "${command}" of the record is not on the page`)
  } else if (!sameList(shown, runs)) {
    fail(where, `the commands of the page and of the record differ: ${JSON.stringify(shown.filter(item => !runs.includes(item)).concat(runs.filter(item => !shown.includes(item))))}`)
  }
  const writtenShell = shellFences(md)
  if (!sameList(writtenShell, runs.map(lines))) fail(`${where}index.md`, `the shell blocks of the twin are not the commands of the record, in order: ${JSON.stringify(writtenShell.filter(item => !runs.map(lines).includes(item)))}`)
  if (record.create && !runs.includes(record.create.command)) fail(`${where}index.json`, 'create.command is not among the commands')
  for (const channel of record.channels || []) if (channel.command && !runs.includes(channel.command)) fail(`${where}index.json`, `the command of ${channel.name} is not among the commands`)
  // the context of a command: its section is a heading of the page and of the
  // twin; its tab is one of the tabs, written as such in both
  const headings = new Set([...html.matchAll(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/g)].map(match => headingKey(textOf(match[1].replace(/<a [^>]*class="hash"[\s\S]*?<\/a>/g, '')))))
  const mdHeadings = new Set([...md.matchAll(/^#{1,4} (.+)$/gm)].map(match => headingKey(inline(match[1]))))
  for (const command of record.commands) {
    const name = `"${command.run.split('\n')[0]}"`
    // the landing names its first command in the hero, under no heading of its own
    if (command.section && ((record.kind !== 'home' && !headings.has(headingKey(command.section))) || !mdHeadings.has(headingKey(command.section)))) fail(`${where}index.json`, `the section "${command.section}" of ${name} is not a heading of the page and of the twin`)
    if (command.tab) {
      if (!command.tabs?.includes(command.tab)) fail(`${where}index.json`, `the tab of ${name} is not among its tabs`)
      if (!text.includes(command.tab)) fail(where, `the tab "${command.tab}" of ${name} is not on the page`)
      if (!md.includes(`**${command.tab}**`) || !md.includes(`${CHOOSE} ${command.tabs.join(', ')}.`)) fail(`${where}index.md`, `the twin does not offer the tab "${command.tab}" among ${command.tabs.join(', ')}`)
    }
  }
  for (const command of runs) if (!written.includes(lines(command))) fail(`${where}index.md`, `the command "${command.split('\n')[0]}" is not in a code block of the twin`)

  if (record.kind === 'release') {
    const version = path.split('/')[1]
    const h1 = textOf(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] || '')
    if (record.version !== version) fail(`${where}index.json`, `version is ${record.version}, the page is ${version}`)
    if (!h1.startsWith(version)) fail(where, `H1 "${h1}" does not name ${version}`)
    if (!md.includes(`- Version: \`${version}\``)) fail(`${where}index.md`, `the version ${version} is not in the twin`)
    if (record.date && !md.includes(`- Date: ${record.date}`)) fail(`${where}index.md`, `the date ${record.date} is not in the twin`)
    if (record.compare && !md.includes(record.compare)) fail(`${where}index.md`, 'the twin does not link the changes since the version before')
    if (record.since && !text.includes(`Changes since ${record.since}`)) fail(where, `the page does not link the changes since ${record.since}`)
    // a link to GitHub only for a tag the build has
    if (record.tagged !== Boolean(record.date)) fail(`${where}index.json`, 'tagged disagrees with date')
    if (!record.tagged && (record.github || record.compare || /\/releases\/tag\/|\/compare\//.test(html))) fail(where, 'links to GitHub for a tag the build does not have')
    // the notice: the note is a record of its day
    if (record.historical !== true || !record.notice) fail(`${where}index.json`, 'no historical notice')
    else {
      if (!text.includes(squash(record.notice))) fail(where, 'the historical notice of the record is not on the page')
      const said = md.split('\n').find(line => line.startsWith('> **Note:** '))
      if (!said || squash(said.replace('> **Note:** ', '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')) !== squash(record.notice)) fail(`${where}index.md`, 'the twin does not repeat the historical notice')
    }
  }
  if (record.kind === 'home' && record.latest_release && !text.includes(record.latest_release.version)) fail(where, `the latest release ${record.latest_release.version} is not on the page`)
  if (record.latest_release && record.version !== record.latest_release.version && !md.includes(record.latest_release.markdown)) fail(`${where}index.md`, 'the twin does not link the latest release')

  // the stop rules: the same rows, in the same order, on the page, in the twin and in the record
  const rules = ruleRows(record.stop_if)
  const shownRules = stopRows(html)
  const writtenRules = mdStopRows(md)
  if (record.stop_if || shownRules || writtenRules) {
    // the first row that differs, or null when the rows are the same
    const differ = rows => {
      if (!rows) return 'no table of stop rules'
      const at = [...Array(Math.max(rows.length, rules.length)).keys()].find(i => rows[i]?.[0] !== rules[i]?.[0] || rows[i]?.[1] !== rules[i]?.[1])
      return at === undefined ? null : `row ${at + 1}: ${JSON.stringify(rows[at] || null)} ≠ ${JSON.stringify(rules[at] || null)}`
    }
    const page = differ(shownRules)
    const twin = differ(writtenRules)
    if (page) fail(where, `the stop rules of the page differ from stop_if of the record, ${page}`)
    if (twin) fail(`${where}index.md`, `the stop rules of the twin differ from stop_if of the record, ${twin}`)
  }

  // the links of the page and of the twin lead somewhere
  for (const anchor of tags(html, 'a')) if (anchor.href) follow(anchor.href, path, where)
  for (const href of mdLinks(md)) follow(href, path, `${where}index.md`)
  // every address of the record leads to a page, a twin or a file of the site
  const addresses = [
    record.url,
    record.markdown,
    record.site?.url,
    record.site?.llms,
    record.latest_release?.url,
    record.latest_release?.markdown,
    record.current,
    ...Object.values(record.neighbours || {}).flatMap(item => (item ? [item.url, item.markdown] : [])),
    ...(record.docs || []).flatMap(item => [item.url, item.markdown, item.record]),
    ...(record.releases || []).flatMap(item => [item.url, item.markdown]),
  ]
  for (const href of addresses.filter(Boolean)) follow(href, path, `${where}index.json`)
  return record
}

// The list of releases names every release page, newest first, with its own facts.
function checkReleases(records) {
  const list = records.get('changelog/')
  if (!list) return
  const notes = [...records.values()].filter(record => record.kind === 'release').sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }))
  const shown = (list.releases || []).map(item => [item.version, item.title, item.date ?? null, item.markdown].join(' | '))
  const pages = notes.map(note => [note.version, note.title, note.date ?? null, note.markdown].join(' | '))
  if (shown.join('\n') !== pages.join('\n')) fail('/changelog/index.json', 'releases differ from the release pages')
  // latest is the newest tagged note, as the pages mark it; latest_release is the newest
  // stable one, the version the commands are pinned to
  const top = notes.find(note => note.date)?.version
  notes.forEach(note => note.latest !== (note.version === top) && fail(`/changelog/${note.version}/index.json`, `latest is ${note.latest}`))
  // only a note whose tag the build has is a release
  const stable = notes.find(note => /^v\d+\.\d+\.\d+$/.test(note.version) && note.date)?.version
  for (const [path, record] of records) {
    if ((record.latest_release?.version ?? undefined) !== stable) fail(`/${path}index.json`, `latest_release is ${record.latest_release?.version}, the newest stable release is ${stable}`)
  }
}

// ---------------------------------------------------------------- llms.txt

function checkLlms(all) {
  if (!file('llms.txt')) return fail('/llms.txt', 'not built')
  const text = read('llms.txt')
  const lines = text.split('\n')
  if (!/^# \S/.test(lines[0])) fail('/llms.txt', 'the first line is not an H1')
  if (!lines.some(line => line.startsWith('> '))) fail('/llms.txt', 'no summary in a quote')
  if (!lines.some(line => line.startsWith('## '))) fail('/llms.txt', 'no section of links')
  for (const href of mdLinks(text)) follow(href, '', '/llms.txt')
  for (const path of all) if (!text.includes(`](${siteUrl}${path}index.md)`)) fail('/llms.txt', `no link to the twin of /${path}`)
}

// ---------------------------------------------------------------- run

if (!existsSync(join(dist, 'index.html'))) {
  console.error(`agent surface: no static export in ${dist}; build with TARGET=static first`)
  process.exit(1)
}
const all = pages().sort()
const records = new Map(all.map(path => [path, checkPage(path)]).filter(([, record]) => record))
checkReleases(records)
checkLlms(all)

if (errors.length) {
  for (const error of errors) console.error(`agent surface: ${error}`)
  console.error(`agent surface: ${errors.length} problem(s) in ${all.length} pages`)
  process.exit(1)
}
console.log(`agent surface: ${all.length} pages, their twins and records agree; ${checked} local links lead somewhere`)
