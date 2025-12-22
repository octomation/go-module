// The releases of the project, read from the notes in content/changelog: one
// file per version, newest first. The date is the date of the tag, when the
// build has the tags.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const NOTES = join(process.cwd(), 'content', 'changelog')

function tagDate(version) {
  try {
    const out = execFileSync('git', ['for-each-ref', '--format=%(creatordate:short)', `refs/tags/${version}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null
  } catch {
    return null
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
    date: tagDate(version),
  }
}

let cache = null

export function releases() {
  if (cache) return cache
  const order = (a, b) => b.version.localeCompare(a.version, 'en', { numeric: true })
  cache = readdirSync(NOTES)
    .filter(file => /^v\d+\.\d+\.\d+.*\.mdx?$/.test(file))
    .map(read)
    .sort(order)
  return cache
}

export const latest = () => releases()[0] || null
