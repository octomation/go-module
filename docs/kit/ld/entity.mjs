// What the site is about, once for every page: the site itself and the repository
// it presents, with the other places that speak for the same repository. Every
// address is built from SITE_URL, site.config.mjs and landing/copy.mjs, so a project
// made from the template gets its own.
import { copy } from '../../landing/copy.mjs'
import { site } from '../../site.config.mjs'
import { siteUrl } from '../../site.mjs'
import { latestStable } from '../releases.mjs'

export const absolute = path => `${siteUrl}${String(path || '').replace(/^\/+/, '')}`

export const ids = {
  website: `${siteUrl}#website`,
  source: `${siteUrl}#source`,
}

// The owner of the repository, from its address on GitHub. Whether it is a person
// or an organization the address does not say.
export function owner() {
  const address = new URL(site.github)
  const name = address.pathname.split('/').filter(Boolean)[0]
  return name ? { name, url: `${address.origin}/${name}` } : null
}

// The homes of the repository besides this site: GitHub, then the pages the hubs
// keep for it (the section reach of the landing). A project without that section
// keeps GitHub only.
export function homes() {
  const reach = copy.reach || {}
  const links = [site.github, reach.home, ...(reach.channels || []).map(channel => channel.href)]
  return [...new Set(links.filter(link => /^https?:\/\//.test(link || '')))]
}

export function website() {
  return {
    '@type': 'WebSite',
    '@id': ids.website,
    url: siteUrl,
    name: site.name,
    description: site.description,
    inLanguage: 'en',
    about: { '@id': ids.source },
  }
}

export function source() {
  // the version people fetch: the newest stable release
  const version = latestStable()?.version
  return {
    '@type': 'SoftwareSourceCode',
    '@id': ids.source,
    name: site.name,
    description: site.description,
    url: siteUrl,
    image: absolute('thumb.png'),
    codeRepository: site.github,
    programmingLanguage: { '@type': 'ComputerLanguage', name: 'Go', url: 'https://go.dev/' },
    ...(site.module && { identifier: site.module }),
    ...(version && { version }),
    sameAs: homes(),
  }
}
