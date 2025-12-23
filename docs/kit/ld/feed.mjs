// The Atom feed of the releases (RFC 4287): one entry a tagged release, newest
// first, dated by its tag. A note whose tag the build does not have is not yet a
// release: it joins the feed with its tag.
import { site } from '../../site.config.mjs'
import { releases } from '../releases.mjs'
import { absolute, owner } from './entity.mjs'

const escape = text =>
  String(text ?? '').replace(/[<>&'"]/g, char => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char])

export function feed() {
  const built = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
  const list = releases().filter(release => release.time)
  const by = owner()
  const home = absolute('changelog/')
  const lines = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">',
    `  <id>${escape(home)}</id>`,
    `  <title>${escape(`${site.name} releases`)}</title>`,
    `  <subtitle>${escape(site.description)}</subtitle>`,
    `  <link rel="self" type="application/atom+xml" href="${escape(absolute('changelog/feed.xml'))}"/>`,
    `  <link rel="alternate" type="text/html" href="${escape(home)}"/>`,
    `  <updated>${list.map(release => release.time).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) || built}</updated>`,
    `  <author><name>${escape(by?.name || site.name)}</name>${by ? `<uri>${escape(by.url)}</uri>` : ''}</author>`,
    `  <icon>${escape(absolute('icon.svg'))}</icon>`,
    ...list.flatMap(release => {
      const url = absolute(`changelog/${release.version}/`)
      return [
        '  <entry>',
        `    <id>${escape(url)}</id>`,
        `    <title>${escape(release.title)}</title>`,
        `    <link rel="alternate" type="text/html" href="${escape(url)}"/>`,
        `    <updated>${release.time}</updated>`,
        `    <published>${release.time}</published>`,
        `    <summary>${escape(release.description)}</summary>`,
        '  </entry>',
      ]
    }),
    '</feed>',
    '',
  ]
  return lines.join('\n')
}
