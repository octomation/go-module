import { generateStaticParamsFor, importPage } from 'nextra/pages'
import { useMDXComponents } from '../../mdx-components'
import { siteUrl } from '../../site.mjs'

export const generateStaticParams = generateStaticParamsFor('mdxPath')

export async function generateMetadata({ params }) {
  const { mdxPath } = await params
  const page = await importPage(mdxPath)
  const { title, description } = page.metadata
  const path = mdxPath?.length ? `${mdxPath.join('/')}/` : ''
  const url = `${siteUrl}${path}`
  // the picture the hubs show too: docs/public/thumb.png, 1200×630
  const images = [{ url: `${siteUrl}thumb.png`, width: 1200, height: 630, alt: '📐 Typical Go module' }]
  return {
    ...page.metadata,
    // the home page heading is the site name: keep it out of the title template
    ...(!path && { title: { absolute: String(title).trim() } }),
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Typical Go module', type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

const Wrapper = useMDXComponents().wrapper

export default async function Page({ params }) {
  const resolvedParams = await params
  const { default: Content, toc, metadata, sourceCode } = await importPage(resolvedParams.mdxPath)

  return (
    <Wrapper toc={toc} metadata={metadata} sourceCode={sourceCode}>
      <Content params={resolvedParams} />
    </Wrapper>
  )
}
