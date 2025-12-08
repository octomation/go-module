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
  const images = [{ url: 'https://cdn.octolab.org/repo/go-module.png', alt: '📐 Module' }]
  return {
    ...page.metadata,
    // the home page heading is the site name: keep it out of the title template
    ...(!path && { title: { absolute: String(title).trim() } }),
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Module', type: 'website', images },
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
