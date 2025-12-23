// The facts of every page of a site, read from the same sources the pages are made
// from: site.config.mjs, landing/copy.mjs, content/docs and content/changelog.
// The twins (index.md, index.json) and llms.txt are written from these facts, and
// kit/agents/check.mjs compares them with the HTML of the build.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { copy } from '../../landing/copy.mjs'
import { site } from '../../site.config.mjs'
import { siteUrl } from '../../site.mjs'
import { docsNav } from '../content.mjs'
import { family } from '../family.mjs'
import { pin } from '../commands/text.mjs'
import { latestStable, newest, releases } from '../releases.mjs'
import { commandsOf, sectionsOf, split, toMarkdown } from './markdown.mjs'

const flat = value => String(value).replace(/\s+/g, ' ').trim()

// The addresses of the page at path ('' for the home page, 'docs/ci/' for a page).
export const urls = path => ({ url: `${siteUrl}${path}`, markdown: `${siteUrl}${path}index.md`, record: `${siteUrl}${path}index.json` })

const ref = (path, title) => path !== undefined && { title, ...urls(path) }

// The newest stable release: the version the commands are pinned to.
export function latestRef() {
  const release = latestStable()
  return release ? { version: release.version, title: release.title, ...urls(`changelog/${release.version}/`) } : null
}

// The source of a page of the documentation: content/docs/<name>.mdx or .md.
function docSource(name) {
  for (const ext of ['.mdx', '.md']) {
    const file = join(process.cwd(), 'content', 'docs', `${name}${ext}`)
    if (existsSync(file)) return { file, mdx: ext === '.mdx', text: readFileSync(file, 'utf8') }
  }
  return null
}

async function docPages() {
  const groups = await docsNav()
  const items = groups.flatMap(group => group.items.map(item => ({ ...item, group: group.title })))
  return items.map((item, at) => {
    const path = item.href.replace(/^\//, '')
    const source = docSource(item.name)
    const { front, body } = split(source?.text || '')
    const heading = /^#\s+(.+)$/m.exec(body)?.[1]?.trim()
    const prev = items[at - 1]
    const next = items[at + 1]
    return {
      kind: 'doc',
      path,
      // Nextra takes the title of a page from its front matter, else from its first heading
      title: front.title || heading || item.title,
      description: front.description || '',
      group: item.group,
      commands: commandsOf(body, { mdx: source?.mdx, front, source: `content/docs/${item.name}` }),
      sections: sectionsOf(body, { mdx: source?.mdx }),
      ...(Array.isArray(front.stop_if) && { stop_if: front.stop_if }),
      body: () => toMarkdown(body, { mdx: source?.mdx, front, dropHeading: !front.title, source: `content/docs/${item.name}` }),
      neighbours: {
        previous: prev ? ref(prev.href.replace(/^\//, ''), prev.title) : null,
        next: next ? ref(next.href.replace(/^\//, ''), next.title) : null,
      },
    }
  })
}

// The note of a release: content/changelog/<version>.md, or .mdx with components.
function noteSource(version) {
  const file = ['.md', '.mdx'].map(ext => join(process.cwd(), 'content', 'changelog', `${version}${ext}`)).find(existsSync)
  return { text: file ? readFileSync(file, 'utf8') : '', mdx: Boolean(file?.endsWith('.mdx')) }
}

function releasePages(start) {
  const list = releases()
  return list.map((release, at) => {
    const note = noteSource(release.version)
    const { body } = split(note.text)
    const older = list[at + 1]
    const newer = list[at - 1]
    return {
      kind: 'release',
      path: `changelog/${release.version}/`,
      title: release.title,
      description: release.description,
      version: release.version,
      date: release.date,
      latest: release.version === newest(list),
      // GitHub knows a release and a comparison only for tags the build has
      ...(release.date && { github: `${site.github}/releases/tag/${release.version}` }),
      ...(release.date && older?.date && { since: older.version, compare: `${site.github}/compare/${older.version}...${release.version}` }),
      start: start ? { title: start.title, ...urls(start.path) } : null,
      commands: commandsOf(body, { mdx: note.mdx, source: `content/changelog/${release.version}` }),
      sections: release.sections,
      body: () => toMarkdown(body, { mdx: note.mdx, dropHeading: true, source: `content/changelog/${release.version}` }),
      neighbours: {
        older: older ? ref(`changelog/${older.version}/`, older.title) : null,
        newer: newer ? ref(`changelog/${newer.version}/`, newer.title) : null,
        up: ref('changelog/', 'Releases'),
      },
    }
  })
}

// The words of app/changelog/page.jsx; the check of the build compares them with the page.
function releasesPage() {
  return {
    kind: 'releases',
    path: 'changelog/',
    title: 'Releases',
    description: `Every release of ${site.name}, newest first: what changed and why it matters to a repository made from the template.`,
    commands: [],
    releases: releases().map(release => ({ version: release.version, title: release.title, date: release.date, description: release.description, ...urls(`changelog/${release.version}/`) })),
    neighbours: { up: ref('', site.name) },
  }
}

// The commands the landing shows, in the order of the page and of its twin: the
// command that creates a repository, the commands of the first push and the tag,
// and the command of each channel of the distribution. The scene of the template
// and the trace of an agent are illustrations, built from what a visitor types.
function homeCommands() {
  const at = (title, run) => run && { run, section: flat(title) }
  return [
    at('Start', site.create),
    ...(copy.run?.acts || []).map(act => at(copy.run.title, act.command)),
    ...(copy.reach?.channels || []).map(channel => at(copy.reach.title, channelCommand(channel))),
  ].filter(Boolean)
}

// The command of a channel as the landing shows it: pinned to the newest stable release.
const channelCommand = channel => channel.command && pin(channel.command, latestStable()?.version)

function homePage(docs) {
  return {
    kind: 'home',
    path: '',
    // the title of app/page.jsx
    title: `${site.name} — ${flat(copy.hero.title)}`,
    description: copy.hero.lead,
    commands: homeCommands(),
    facts: (copy.hero.facts || []).map(fact => ({ value: String(fact.value), label: String(fact.label ?? '') })),
    acts: (copy.run?.acts || []).filter(act => act.command).map(act => ({ name: act.name, command: act.command, steps: (act.steps || []).map(step => `${step.job}: ${step.note}`) })),
    layers: (copy.box?.layers || []).map(layer => ({ name: layer.name, text: layer.text, files: layer.files || [] })),
    channels: (copy.reach?.channels || []).map(channel => ({ name: channel.name, ...(channel.what && { what: channel.what }), url: channel.href, ...(channel.command && { command: channelCommand(channel) }) })),
    family: family.filter(item => item.slug !== site.slug).map(item => ({ name: item.name, line: item.line || '', url: item.url })),
    docs,
    neighbours: { next: docs[0] ? ref(docs[0].path, docs[0].title) : null },
  }
}

let cache = null

// Every page of the site: the home page, the documentation, the releases.
export async function sitePages() {
  if (cache) return cache
  const docs = await docPages()
  cache = [homePage(docs), ...docs, releasesPage(), ...releasePages(docs[0])]
  return cache
}

export async function pageAt(path) {
  return (await sitePages()).find(page => page.path === path) || null
}
