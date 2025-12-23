// The route handlers of the twins: app/**/index.md/route.js and index.json/route.js
// export the page at their own path. Each route is static: the export writes a file.
import { markdownOf, recordOf, llmsTxt } from './render.mjs'
import { pageAt, sitePages } from './pages.mjs'

const reply = (body, type) => new Response(body, { headers: { 'Content-Type': `${type}; charset=utf-8` } })

// The twin of the page at path ('' for the home page): format is md or json.
export async function twin(path, format) {
  const page = await pageAt(path)
  if (!page) return new Response('Not found', { status: 404 })
  return format === 'md' ? reply(markdownOf(page), 'text/markdown') : reply(`${JSON.stringify(recordOf(page), null, 2)}\n`, 'application/json')
}

export const llms = async () => reply(await llmsTxt(), 'text/plain')

// The placeholder of a route with no page, removed from the export after the build.
export const NO_PAGE = '_none'

// The pages of the documentation below /docs/, as the params of app/docs/[page]/.
export async function docParams() {
  const pages = await sitePages()
  const params = pages.filter(page => page.kind === 'doc' && page.path !== 'docs/').map(page => ({ page: page.path.split('/')[1] }))
  // a static export needs one route at least: the placeholder answers not found
  return params.length ? params : [{ page: NO_PAGE }]
}
