import { components } from './kit/mdx.jsx'

// Nextra asks this file what Markdown turns into. The family has no wrapper here:
// a page builds its own shell around the content, see kit/docs.jsx.
export function useMDXComponents(extra) {
  return { ...components, ...extra }
}
