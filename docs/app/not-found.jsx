import { Missing } from '../kit/missing.jsx'
import { site } from '../site.config.mjs'

export const metadata = { title: 'Page not found', robots: { index: false } }

export default function NotFound() {
  return <Missing site={site} />
}
