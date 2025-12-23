import { docParams, twin } from '../../../../kit/agents/routes.mjs'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = docParams

export async function GET(request, { params }) {
  const { page } = await params
  return twin(`docs/${page}/`, 'json')
}
