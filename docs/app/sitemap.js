import { pages } from '../kit/ld/pages.mjs'

export const dynamic = 'force-static'

export default async function sitemap() {
  return (await pages()).map(page => ({ url: page.url, ...(page.date && { lastModified: page.date }) }))
}
