// What an agent reads instead of the HTML: the Markdown twin of a page (index.md),
// the record of its facts (index.json) and the index of the site (llms.txt).
import { copy } from '../../landing/copy.mjs'
import { site } from '../../site.config.mjs'
import { siteUrl } from '../../site.mjs'
import { latestRef, sitePages, urls } from './pages.mjs'
import { historical, historicalText, plain, repoFile } from './words.mjs'

export const SCHEMA = 'schema/page.v1.json'
export const schemaUrl = () => `${siteUrl}${SCHEMA}`
export const llmsUrl = () => `${siteUrl}llms.txt`

// a missing field of the copy is left out, as the page leaves it out
const flat = value => (value == null ? '' : String(value).replace(/\s+/g, ' ').trim())
const link = (title, url) => `[${title}](${url})`
const fence = command => ['```sh', command, '```'].join('\n')

function head(page) {
  const { url, record } = urls(page.path)
  const lines = [`- Page: ${url}`, `- Facts: ${record}`]
  if (page.kind === 'release') {
    lines.push(`- Version: \`${page.version}\`${page.latest ? ', the latest release' : ''}`)
    if (page.date) lines.push(`- Date: ${page.date}`)
    if (page.github) lines.push(`- GitHub release: ${page.github}`)
    else lines.push('- Tag: not in this repository yet, so this note is not a release here')
    if (page.compare) lines.push(`- Changes since ${page.since}: ${page.compare}`)
  }
  const latest = latestRef()
  if (latest && page.version !== latest.version) lines.push(`- Latest release: ${link(latest.title, latest.markdown)}`)
  lines.push(`- Site: ${link(site.name, `${siteUrl}index.md`)}, every page in ${llmsUrl()}`)
  return [`# ${page.title}`, page.description && `> ${flat(page.description)}`, lines.join('\n'), page.kind === 'release' && noticeOf(page)].filter(Boolean).join('\n\n')
}

// The notice of a release page, as the page shows it above the note.
function noticeOf(page) {
  const notice = historical(page.version, page.start)
  return `> **Note:** ${notice.before}${page.start ? link(notice.title, page.start.markdown) : ''}${notice.after}`
}

const NAMES = { previous: 'Previous', next: 'Next', older: 'Older', newer: 'Newer', up: 'Up' }

function beside(page) {
  const lines = Object.entries(page.neighbours || {})
    .filter(([, item]) => item)
    .map(([way, item]) => `- ${NAMES[way]}: ${link(item.title, item.markdown)}`)
  return lines.length ? `## Pages beside this one\n\n${lines.join('\n')}` : ''
}

function homeBody(page) {
  const parts = []
  const start = page.docs[0]
  const agents = page.docs.find(doc => doc.path === 'docs/agents/')
  if (page.facts.length) parts.push(page.facts.map(fact => `- ${fact.value}: ${fact.label}`).join('\n'))
  parts.push(
    [
      '## Start',
      `Create a repository from the template: ${site.generate}, the page behind Use this template, or the GitHub CLI.`,
      fence(site.create),
      ...(site.createNote ? [flat(site.createNote)] : []),
      [
        start && `Then follow ${link(start.title, urls(start.path).markdown)}.`,
        `A coding agent reads \`AGENTS.md\` at the root of the new repository first, a copy of ${link('the one of the template', repoFile('AGENTS.md'))}${agents ? `, then ${link(agents.title, urls(agents.path).markdown)}` : ''}.`,
      ]
        .filter(Boolean)
        .join(' '),
    ]
      .filter(Boolean)
      .join('\n\n'),
  )
  if (page.layers.length) {
    parts.push(['## What is in the box', page.layers.map(layer => `- **${layer.name}.** ${layer.text}${layer.files.length ? ` Files: ${layer.files.map(file => `\`${file}\``).join(', ')}.` : ''}`).join('\n')].join('\n\n'))
  }
  if (copy.run && page.acts.length) {
    parts.push(
      [
        `## ${flat(copy.run.title)}`,
        flat(copy.run.lead),
        ...page.acts.map(act => [fence(act.command), act.steps.length && act.steps.map(step => `- ${step}`).join('\n')].filter(Boolean).join('\n\n')),
      ]
        .filter(Boolean)
        .join('\n\n'),
    )
  }
  if (copy.reach && page.channels.length) {
    parts.push(
      [
        `## ${flat(copy.reach.title)}`,
        flat(copy.reach.lead),
        ...page.channels.map(channel => [`- ${link(channel.name, channel.url)}${channel.what ? `: ${channel.what}.` : ''}`, channel.command && fence(channel.command)].filter(Boolean).join('\n\n')),
        flat(copy.reach.note),
      ]
        .filter(Boolean)
        .join('\n\n'),
    )
  }
  if (copy.agents?.lead) {
    parts.push(['## For agents', flat(copy.agents.lead), copy.agents.prompt && `A request a person can give an agent:\n\n> ${flat(copy.agents.prompt)}`].filter(Boolean).join('\n\n'))
  }
  parts.push(['## Documentation', page.docs.map(doc => `- ${link(doc.title, urls(doc.path).markdown)}: ${flat(doc.description)}`).join('\n')].join('\n\n'))
  const latest = latestRef()
  if (latest) parts.push(['## Releases', `The latest release is ${link(latest.title, latest.markdown)}. ${link('Every release', urls('changelog/').markdown)}.`].join('\n\n'))
  if (page.family.length) parts.push(['## The family', page.family.map(item => `- ${link(item.name, item.url)}: ${item.line}`).join('\n')].join('\n\n'))
  return parts.join('\n\n')
}

function releasesBody(page) {
  if (!page.releases.length) return 'No release is tagged yet.'
  return page.releases.map(release => `- ${link(release.title, release.markdown)}${release.date ? `, ${release.date}` : ''}. ${flat(release.description)}`).join('\n')
}

// The Markdown twin of a page.
export function markdownOf(page) {
  const body = page.kind === 'home' ? homeBody(page) : page.kind === 'releases' ? releasesBody(page) : page.body()
  return `${[head(page), body, beside(page)].filter(Boolean).join('\n\n')}\n`
}

const refOut = item => item && { title: item.title, url: item.url, markdown: item.markdown }

// The record of the facts of a page, valid against public/schema/page.v1.json.
export function recordOf(page) {
  const { url, markdown } = urls(page.path)
  const latest = latestRef()
  const record = {
    $schema: schemaUrl(),
    kind: page.kind,
    title: page.title,
    description: flat(page.description),
    url,
    markdown,
    site: {
      name: site.name,
      url: siteUrl,
      repository: site.github,
      agents: repoFile('AGENTS.md'),
      ...(site.module && { module: site.module }),
      llms: llmsUrl(),
    },
    latest_release: latest && { version: latest.version, url: latest.url, markdown: latest.markdown },
  }
  if (page.kind === 'release') {
    Object.assign(record, {
      version: page.version,
      date: page.date || null,
      latest: page.latest,
      tagged: Boolean(page.date),
      ...(page.github && { github: page.github }),
      ...(page.compare && { since: page.since, compare: page.compare }),
      // the note is a record of its day; current is how a project starts now
      historical: true,
      notice: historicalText(historical(page.version, page.start)),
      ...(page.start && { current: page.start.url }),
    })
  }
  if (page.kind === 'home') {
    Object.assign(record, {
      create: { template: site.generate, command: site.create, ...(site.createNote && { note: flat(site.createNote) }) },
      facts: page.facts,
      channels: page.channels,
      family: page.family,
      docs: page.docs.map(doc => ({ title: doc.title, group: doc.group, ...urls(doc.path) })),
    })
  }
  if (page.kind === 'doc') record.group = page.group
  if (page.kind === 'releases') record.releases = page.releases.map(release => ({ version: release.version, title: release.title, date: release.date || null, url: release.url, markdown: release.markdown }))
  record.commands = page.commands
  if (page.sections) record.sections = page.sections
  if (page.stop_if) record.stop_if = page.stop_if.map(rule => ({ condition: plain(rule.condition), action: plain(rule.action) }))
  record.neighbours = Object.fromEntries(Object.entries(page.neighbours || {}).map(([way, item]) => [way, refOut(item) || null]))
  return record
}

// /llms.txt: what the site is and the twin of every page, in the form of llmstxt.org.
export async function llmsTxt() {
  const pages = await sitePages()
  const home = pages.find(page => page.kind === 'home')
  const item = page => `- ${link(page.title, urls(page.path).markdown)}${page.description ? `: ${flat(page.description)}` : ''}`
  const docs = pages.filter(page => page.kind === 'doc')
  const groups = [...new Set(docs.map(page => page.group))]
  const parts = [
    `# ${site.name}`,
    `> ${flat(site.description)}`,
    [
      `Every page of this site has a Markdown twin, \`index.md\`, and a record of its facts, \`index.json\`, next to it. The records follow the JSON Schema ${schemaUrl()}.`,
      `The repository is ${site.github}; a coding agent reads its ${link('AGENTS.md', repoFile('AGENTS.md'))} first.`,
    ].join(' '),
    ['## Start', item(home)].join('\n\n'),
    ...groups.map(group => [`## Documentation: ${group}`, docs.filter(page => page.group === group).map(item).join('\n')].join('\n\n')),
    ['## Releases', pages.filter(page => page.kind === 'releases' || page.kind === 'release').map(item).join('\n')].join('\n\n'),
    ['## Optional', [`- ${link('Repository', site.github)}: the source of the template and of this site`, `- ${link('AGENTS.md', repoFile('AGENTS.md'))}: the instructions for a coding agent in the repository`].join('\n')].join('\n\n'),
  ]
  return `${parts.join('\n\n')}\n`
}
