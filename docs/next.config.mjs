import nextra from 'nextra'
import { codeTheme } from './kit/code-theme.mjs'

const withNextra = nextra({
  readingTime: true,
  mdxOptions: { rehypePrettyCodeOptions: { theme: codeTheme } },
})
const staticExport = process.env.TARGET === 'static'

export default withNextra({
  // Next must not write its own notes for agents into the repository
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  basePath: process.env.BASE_PATH || '',
  trailingSlash: true,
  // Keep explicit slashes on version-like routes such as /changelog/v1.0.0/.
  skipTrailingSlashRedirect: true,
  env: {
    // the base path for links that Next does not rewrite, such as files of public/
    BASE_PATH: process.env.BASE_PATH || '',
    // other addresses of the family for a local stand, see kit/family.mjs
    FAMILY_ORIGINS: process.env.FAMILY_ORIGINS || '',
  },
  ...(staticExport && {
    output: 'export',
    distDir: 'dist',
    images: { unoptimized: true },
  }),
})
