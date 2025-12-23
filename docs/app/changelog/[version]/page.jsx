import { notFound } from 'next/navigation'
import { importPage } from 'nextra/pages'
import { docsNav, social } from '../../../kit/content.mjs'
import { Note, releaseNav, Shell } from '../../../kit/docs.jsx'
import { ReleaseLd } from '../../../kit/ld/index.jsx'
import { releases, versionParams } from '../../../kit/releases.mjs'
import { site } from '../../../site.config.mjs'

export const dynamicParams = false

export const generateStaticParams = versionParams

const find = version => releases().find(release => release.version === version)

export async function generateMetadata({ params }) {
  const { version } = await params
  const release = find(version)
  if (!release) return {}
  return {
    title: release.title,
    description: release.description,
    ...social({ path: `changelog/${version}/`, title: `${release.title} · ${site.name}`, description: release.description }),
  }
}

// the note opens with its own heading; the page shows it in the head instead
const Hidden = () => null

export default async function Page({ params }) {
  const { version } = await params
  const release = find(version)
  if (!release) notFound()
  const { default: Content, toc } = await importPage(['changelog', version])
  return (
    <Shell groups={releaseNav(releases())} label="Releases">
      <Note site={site} release={release} releases={releases()} start={(await docsNav())[0]?.items[0]} toc={toc.filter(item => item.depth > 1)}>
        <Content components={{ h1: Hidden }} />
      </Note>
      <ReleaseLd release={release} />
    </Shell>
  )
}
