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
  // the visibility is the person's choice; private is the safe one to offer
  create: `gh repo create my-module --template ${repo} --private --clone`,
  createNote: 'Creates a private repository in your GitHub account from main of the template and clones it. Under the github.com path, the example integration test passes only in a public one: pick --public for it. An agent asks you for the name and the visibility first.',
}
