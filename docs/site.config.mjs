// What this site is: a member of the Typical Go family and the facts of its own
// repository. The kit reads everything about the site from here.
import { member } from './kit/family.mjs'

const repo = 'octomation/go-module'

export const site = {
  ...member('go-module'),
  description: 'A template of a Go module with linting, tests, CI, documentation and releases already wired.',
  module: 'go.octolab.org/template/module',
  github: `https://github.com/${repo}`,
  generate: `https://github.com/${repo}/generate`,
  create: `gh repo create my-module --template ${repo} --public --clone`,
}
