// The releases of the project, read from the notes in content/changelog: one
// file per version, newest first. The date is the date of the tag, when the
// build has the tags; the time is the full moment of the tag, for the feed.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const NOTES = join(process.cwd(), 'content', 'changelog')

function tagDate(version) {
  try {
    const out = execFileSync('git', ['for-each-ref', '--format=%(creatordate:short) %(creatordate:iso-strict)', `refs/tags/${version}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    const [date, time] = out.split(' ')
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date, time } : { date: null, time: null }
  } catch {
    return { date: null, time: null }
  }
}

function read(file) {
  const version = file.replace(/\.mdx?$/, '')
  const text = readFileSync(join(NOTES, file), 'utf8')
  const front = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] || ''
  const field = name => {
    const value = new RegExp(`^${name}:\\s*(.+)$`, 'm').exec(front)?.[1]?.trim()
    return value?.replace(/^(["'])(.*)\1$/, '$2')
  }
  const heading = /^#\s+(.+)$/m.exec(text)?.[1]?.trim() || version
  const title = field('title') || heading
  const body = text.replace(/^---\n[\s\S]*?\n---/, '').replace(/^#\s+.+$/m, '')
  const first = body.split(/\n\s*\n/).map(part => part.trim()).find(part => part && !part.startsWith('#') && !part.startsWith('!'))
  return {
    version,
    title,
    slogan: title.replace(/^v[\d.]+\s+[—–-]\s+/, ''),
    description: field('description') || (first || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' '),
    sections: [...body.matchAll(/^##\s+(.+)$/gm)].map(match => match[1].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')),
    ...tagDate(version),
  }
}

let cache = null

export function releases() {
  if (cache) return cache
  const order = (a, b) => b.version.localeCompare(a.version, 'en', { numeric: true })
  // a project can have no notes yet, and git keeps no empty folder
  cache = (existsSync(NOTES) ? readdirSync(NOTES) : [])
    .filter(file => /^v\d+\.\d+\.\d+.*\.mdx?$/.test(file))
    .map(read)
    .sort(order)
  return cache
}

// The newest release: the newest note whose tag the build has. A note without its
// tag is not a release yet: it is written before the tag, and a project made from
// the template has the notes of the template without its tags.
export const latest = () => releases().find(release => release.date) || null

// The version of the newest release among these notes, for a page that marks it.
export const newest = list => list.find(release => release.date)?.version || null

// A stable version: vX.Y.Z with no pre-release part such as -rc.1.
export const stable = version => /^v\d+\.\d+\.\d+$/.test(version || '')

// The newest stable release: the version a command is pinned to. Only a note
// whose tag the build has is a release: a note is written before its tag, and a
// project made from the template has the notes of the template without its tags.
// Without such a release the commands keep their unpinned form, see pin().
export const latestStable = () => releases().find(release => stable(release.version) && release.date) || null

// The params of the routes of one release. A static export needs at least one
// route, so a project with no notes yet gets one that answers not found.
export const NO_RELEASE = '_none'
export const versionParams = () => (releases().length ? releases().map(release => ({ version: release.version })) : [{ version: NO_RELEASE }])
