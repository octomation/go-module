// The components a page uses to show the facts an agent also reads from its twins:
// the stop rules of the front matter and a link to a file of the repository.
// kit/agents/markdown.mjs writes the same components into index.md.
import { repoFile, STOP_HEAD } from './words.mjs'

// `code` in a string of the front matter, as on the rest of the page.
function Inline({ children }) {
  return String(children)
    .split(/(`[^`]*`)/)
    .filter(Boolean)
    .map((part, i) => (part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part))
}

// <StopIf rules={metadata.stop_if} />: the stop rules of the page, one row a rule.
export function StopIf({ rules = [] }) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {STOP_HEAD.map(name => (
              <th key={name}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rules.map(rule => (
            <tr key={rule.condition}>
              <td>
                <Inline>{rule.condition}</Inline>
              </td>
              <td>
                <Inline>{rule.action}</Inline>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// <RepoFile path="AGENTS.md" />: the file on the default branch of the repository.
export function RepoFile({ path }) {
  return (
    <a href={repoFile(path)} target="_blank" rel="noreferrer">
      <code>{path}</code>
    </a>
  )
}

export const components = { StopIf, RepoFile }
