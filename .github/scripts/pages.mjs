#!/usr/bin/env node
// The documentation site on GitHub Pages: the guardrails of doctor.yml.
// Zero dependencies: Node.js 22 or later, fetch and git.
//
//   pages.mjs site-env                     the SITE_URL and BASE_PATH of a build, from .github/settings.json
//   pages.mjs pages <base-url>             the URL Pages serves is the one .github/settings.json expects
//   pages.mjs settings                     Pages on GitHub matches .github/settings.json: workflow builds,
//                                          the custom domain, an approved certificate, HTTPS enforced
//   pages.mjs smoke <site-url> [--retries <n>]
//                                          the deployed site serves its pages and assets, over HTTPS only
//
// settings reads the API with GH_TOKEN or GITHUB_TOKEN; a workflow token needs pages: read.

import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const SETTINGS = '.github/settings.json'

// pagesConfig reads the pages block of .github/settings.json.
export function pagesConfig(file = SETTINGS) {
  return JSON.parse(readFileSync(file, 'utf8')).pages || null
}

// repoSlug is owner/name from GITHUB_REPOSITORY or the origin remote.
export function repoSlug(env = process.env) {
  if (env.GITHUB_REPOSITORY) return env.GITHUB_REPOSITORY
  try {
    const url = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    return url.match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/)?.[1] || null
  } catch {
    return null
  }
}

// expectedSite is the URL the site is built for: the custom domain, or the default one.
export function expectedSite(pages, slug) {
  if (pages?.cname) return `https://${pages.cname}/`
  if (!slug) return null
  const [owner, name] = slug.toLowerCase().split('/')
  return name === `${owner}.github.io` ? `https://${name}/` : `https://${owner}.github.io/${name}/`
}

export const slash = (url) => url.replace(/\/*$/, '/')

// siteEnv is what a build needs when configure-pages does not run: a pull request.
export function siteEnv(pages, slug) {
  const site = expectedSite(pages, slug)
  if (!site) throw new Error('cannot resolve the Pages URL; set GITHUB_REPOSITORY or the origin remote')
  return { SITE_URL: site, BASE_PATH: new URL(site).pathname.replace(/\/$/, '') }
}

// pagesCheck: the build bakes the base path and the origin in, so a domain
// changed in Settings but not in settings.json (or the reverse) must stop the
// build, not ship it.
export function pagesCheck(baseUrl, pages, slug) {
  const expected = expectedSite(pages, slug)
  if (!baseUrl) return ['no Pages base URL; is actions/configure-pages set up?']
  if (!expected) return ['cannot resolve the repository; set GITHUB_REPOSITORY or the origin remote']
  if (slash(baseUrl) === expected) return []
  if (slash(baseUrl).replace(/^http:/, 'https:') === expected) {
    return [`Pages serves ${slash(baseUrl)} over plain HTTP; turn on Enforce HTTPS in Settings → Pages`]
  }
  return [`Pages serves ${slash(baseUrl)}, ${SETTINGS} expects ${expected}; update pages.cname there or Settings → Pages → Custom domain so they agree`]
}

// settingsCheck compares the Pages site of the API with settings.json.
export function settingsCheck(site, want, slug) {
  const where = `https://github.com/${slug}/settings/pages`
  if (!site) return [`Pages is not enabled for ${slug}; enable it with GitHub Actions as the source: ${where}`]
  const errors = []
  const buildType = want.build_type || 'workflow'
  if (site.build_type !== buildType) errors.push(`Pages builds from ${site.build_type}, ${SETTINGS} wants ${buildType}: ${where}`)
  if ((site.cname || null) !== (want.cname || null)) {
    errors.push(`Pages domain is ${site.cname || 'the default'}, ${SETTINGS} says ${want.cname || 'the default'}; align them (${where}), then rebuild: gh workflow run cd.docs.yml`)
  }
  if (want.https_enforced !== undefined && site.https_enforced !== want.https_enforced) {
    errors.push(`Enforce HTTPS is ${site.https_enforced ? 'on' : 'off'}, ${SETTINGS} wants it ${want.https_enforced ? 'on' : 'off'}: ${where}`)
  }
  const cert = site.https_certificate
  if (want.cname && want.https_enforced && cert && cert.state !== 'approved') {
    errors.push(`the certificate for ${want.cname} is ${cert.state}: ${cert.description || 'not approved yet'}`)
  }
  if (want.cname && site.protected_domain_state && site.protected_domain_state !== 'verified') {
    errors.push(`${want.cname} is ${site.protected_domain_state}, not verified for the organization; verify it in the organization's Pages settings`)
  }
  return errors
}

export async function fetchPagesSite(slug, env = process.env) {
  const token = env.GH_TOKEN || env.GITHUB_TOKEN
  const api = (env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '')
  const res = await fetch(`${api}/repos/${slug}/pages`, {
    headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', ...(token && { authorization: `Bearer ${token}` }) },
    signal: AbortSignal.timeout(15000),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`GET /repos/${slug}/pages: ${res.status} ${(await res.text()).slice(0, 300)}`)
  return res.json()
}

export async function probe(url, init = {}) {
  try {
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000), ...init })
    return { status: res.status, type: res.headers.get('content-type') || '', location: res.headers.get('location'), text: init.method === 'HEAD' ? '' : await res.text() }
  } catch (e) {
    return { status: 0, type: '', location: null, text: '', error: e.cause?.code || e.message }
  }
}

const REDIRECTS = [301, 302, 307, 308]

// smokeOnce checks a deployed site once. fallback is the default Pages URL,
// which must redirect to a custom domain; get replaces the HTTP client in tests.
export async function smokeOnce(site, fallback, get = probe) {
  const errors = []
  const expect = (cond, msg) => { if (!cond) errors.push(msg) }
  const show = (r) => r.error || `HTTP ${r.status}`

  const home = await get(site)
  expect(home.status === 200 && home.type.includes('text/html'), `${site}: ${show(home)}, want an HTML page`)
  if (home.status !== 200) return errors

  // A stale base path is exactly this: the page loads, its assets do not.
  const assets = [...new Set(home.text.match(/(?:href|src)="([^"]*\/_next\/static\/[^"]+\.(?:css|js))"/g) || [])]
    .map((a) => new URL(a.replace(/^(?:href|src)="|"$/g, ''), site).href)
  expect(assets.length > 0, `${site}: no /_next/static assets referenced`)
  for (const url of [assets.find((a) => a.endsWith('.css')), assets.find((a) => a.endsWith('.js'))].filter(Boolean)) {
    const r = await get(url, { method: 'HEAD' })
    expect(r.status === 200, `${url}: ${show(r)}; the site was built for another base path, rebuild it`)
  }

  // relative assets keep a site built for an old domain working: the address
  // the page names for itself tells which one it was built for
  const names = [
    home.text.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/)?.[1],
    home.text.match(/<meta[^>]+property="og:url"[^>]+content="([^"]+)"/)?.[1],
  ].filter(Boolean)
  expect(names.length > 0, `${site}: no canonical link or og:url to tell the address it was built for`)
  for (const self of names) expect(slash(self) === site, `${site} names itself ${self}; SITE_URL is stale, rebuild the site`)

  const og = home.text.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/)?.[1]
  if (og) {
    // a picture on another host, such as a CDN, tells nothing about SITE_URL
    const local = [site, fallback].filter(Boolean).some((u) => new URL(og, site).host === new URL(u).host)
    if (local) expect(og.startsWith(site), `og:image ${og} is outside ${site}; SITE_URL is stale, rebuild the site`)
    const r = await get(og, { method: 'HEAD' })
    expect(r.status === 200 && r.type.startsWith('image/'), `${og}: ${show(r)}, want an image`)
  } else {
    errors.push(`${site}: no og:image`)
  }

  const missing = await get(new URL('smoke-missing-page/', site).href)
  expect(missing.status === 404 && missing.text.includes('/_next/static/'), `${site}smoke-missing-page/: ${show(missing)}, want the site's own 404`)

  // HTTPS only: the plain HTTP address answers with a redirect to HTTPS, never a page.
  if (site.startsWith('https://')) {
    const plain = site.replace(/^https:/, 'http:')
    const r = await get(plain)
    expect(REDIRECTS.includes(r.status) && r.location === site,
      `${plain}: ${show(r)} to ${r.location}, want a redirect to ${site}; turn on Enforce HTTPS`)
  }

  // With a custom domain, the default one only redirects.
  if (fallback && slash(fallback) !== site) {
    const r = await get(slash(fallback))
    expect(REDIRECTS.includes(r.status) && r.location === site,
      `${slash(fallback)}: ${show(r)} to ${r.location}, want a redirect to ${site}`)
  }
  return errors
}

// smoke retries: Pages may serve the previous deployment for a while after
// deploy-pages returns.
export async function smoke(site, { retries = 20, fallback, wait = 15000, get = probe } = {}) {
  if (!Number.isInteger(retries) || retries < 0) return [`--retries must be a non-negative integer, got ${retries}`]
  if (!/^https?:\/\//.test(site || '')) return [`the site URL must be http(s)://…, got ${site || 'nothing'}`]
  let errors = []
  for (let i = 0; i <= retries; i++) {
    errors = await smokeOnce(slash(site), fallback, get)
    if (!errors.length || i === retries) break
    await new Promise((r) => setTimeout(r, wait))
  }
  return errors
}

function args(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i]
    else out._.push(argv[i])
  }
  return out
}

async function main(argv) {
  const [mode, ...rest] = argv
  const opts = args(rest)
  const report = (label, errors) => {
    errors.forEach((e) => console.error(`${label}: ${e}`))
    return errors.length ? 1 : 0
  }
  const slug = repoSlug()
  switch (mode) {
    case 'site-env':
      for (const [k, v] of Object.entries(siteEnv(pagesConfig(), slug))) console.log(`${k}=${v}`)
      return 0
    case 'pages':
      return report('pages', pagesCheck(opts._[0], pagesConfig(), slug))
    case 'settings': {
      const want = pagesConfig()
      if (!want) return report('settings', [`${SETTINGS} declares no pages`])
      const errors = settingsCheck(await fetchPagesSite(slug), want, slug)
      if (!errors.length) console.log(`settings: Pages serves ${expectedSite(want, slug)} from GitHub Actions${want.https_enforced ? ', HTTPS enforced' : ''}`)
      return report('settings', errors)
    }
    case 'smoke': {
      const site = opts._[0]
      if (!site) {
        console.error('usage: pages.mjs smoke <site-url> [--retries <n>]')
        return 2
      }
      const fallback = expectedSite(null, slug)
      const errors = await smoke(site, { retries: Number(opts.retries ?? 20), fallback })
      if (!errors.length) console.log(`smoke: ${slash(site)} serves its pages and assets${site.startsWith('https://') ? ', and only over HTTPS' : ''}`)
      return report('smoke', errors)
    }
    default:
      console.error('usage: pages.mjs site-env | pages <base-url> | settings | smoke <site-url> [--retries <n>]')
      return 2
  }
}

function isMain() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isMain()) {
  try {
    process.exitCode = await main(process.argv.slice(2))
  } catch (e) {
    console.error(`pages: ${e.message}`)
    process.exitCode = 1
  }
}
