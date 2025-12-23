// The words and addresses the page, its Markdown twin and its record share. A small
// module of its own, so that the components of a page do not load the Markdown tools.
import { site } from '../../site.config.mjs'

// The head of the table of the stop rules.
export const STOP_HEAD = ['Stop when', 'What to do']

// The URL of a file of the repository on its default branch: GitHub resolves HEAD
// to it, whatever the branch is called.
export const repoFile = path => `${site.github}/blob/HEAD/${String(path).replace(/^\//, '')}`

// The line a twin writes above tabs: they are alternatives, not steps.
export const CHOOSE = 'Choose one of these ways:'

// The notice at the top of the page of a release: the note is a record of its
// day. Before and after surround the link to the page that starts a project now.
export function historical(version, start) {
  const before = `This is the note of ${version} as it was released, and its commands can be out of date.`
  return start ? { before: `${before} To start a project now, follow `, title: start.title, after: '.' } : { before, title: '', after: '' }
}
export const historicalText = notice => `${notice.before}${notice.title}${notice.after}`

// The text of a rule without the marks of inline code: the words an agent compares.
export const plain = text => String(text).replace(/`([^`]*)`/g, '$1')
