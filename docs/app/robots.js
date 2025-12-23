import { absolute } from '../kit/ld/entity.mjs'

export const dynamic = 'force-static'

// Every agent may read every page; the sitemap lists them.
export default function robots() {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: absolute('sitemap.xml') }
}
