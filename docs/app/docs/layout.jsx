import { docsNav } from '../../kit/content.mjs'
import { Shell } from '../../kit/docs.jsx'

export default async function DocsLayout({ children }) {
  return (
    <Shell groups={await docsNav()} label="Documentation" numbered>
      {children}
    </Shell>
  )
}
