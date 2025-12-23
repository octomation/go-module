import { twin } from '../../../kit/agents/routes.mjs'

export const dynamic = 'force-static'

export const GET = () => twin('changelog/', 'json')
