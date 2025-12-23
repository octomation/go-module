import { Landing } from '../kit/landing.jsx'
import { HomeLd } from '../kit/ld/index.jsx'
import { latest, latestStable } from '../kit/releases.mjs'
import { social } from '../kit/content.mjs'
import { copy } from '../landing/copy.mjs'
import { Demo } from '../landing/demo.jsx'
import { site } from '../site.config.mjs'

export const metadata = {
  // the home page names the site: keep it out of the title template
  title: { absolute: `${site.name} — ${copy.hero.title.replace(/\s+/g, ' ')}` },
  description: copy.hero.lead,
  ...social({ path: '', title: site.name, description: copy.hero.lead }),
}

export default function Page() {
  const release = latest()
  return (
    <>
      <Landing site={site} copy={copy} latest={release && { version: release.version, slogan: release.slogan, stable: latestStable()?.version }}>
        <Demo />
      </Landing>
      <HomeLd />
    </>
  )
}
