// The words of the landing. The sections and their order belong to the kit; a
// project made from the template rewrites this file and landing/demo.jsx.

export const copy = {
  hero: {
    title: 'Skip to\nthe code.',
    lead: 'A Go module template with linting, tests, CI, documentation and releases already wired. Press the button, rename the module, and your first commit is the code you came to write.',
    // the shape of the first screen, and what it does under the main button
    params: { yours: 0 },
    over: { yours: 1 },
    tag: { anchor: 'yours', text: 'The last block is yours' },
    facts: [
      { value: '1 click', label: 'to a repository of your own' },
      { value: 'Go 1.26 · 1.27', label: 'and the latest, on every push' },
      { value: '4 tools', label: 'pinned for CI and your laptop' },
      { value: '11 workflows', label: 'in the repository from the start' },
    ],
  },

  chores: {
    eyebrow: 'The week you skip',
    title: 'You were about to spend a week on this.',
    after: 'All of it is done before you clone.',
    count: 'done before you clone',
    items: [
      { text: 'Pick a linter and settle its config', by: 'golangci-lint' },
      { text: 'Run the tests on every Go you support', by: 'Go 1.26 · 1.27 · latest' },
      { text: 'Scan the dependencies for vulnerabilities', by: 'govulncheck' },
      { text: 'Keep the imports in order', by: 'goimports' },
      { text: 'Generate the mocks', by: 'mockgen' },
      { text: 'Pin the tools, the same in CI and on a laptop', by: 'tools/go.mod' },
      { text: 'Write a Makefile people can read', by: 'make help' },
      { text: 'Try another Go without installing it', by: 'make go-1.27' },
      { text: 'Stand up a documentation site', by: 'Nextra' },
      { text: 'Deploy it on every change', by: 'GitHub Pages' },
      { text: 'Turn a note and a tag into a release', by: 'cd.yml' },
      { text: 'Pin every action to a commit', by: 'full SHA' },
      { text: 'Group the dependency updates', by: 'Dependabot' },
      { text: 'Watch the site, the pins and the tokens', by: 'doctor.yml' },
    ],
  },

  box: {
    eyebrow: 'What is in the box',
    title: 'Five layers.\nOne of them is yours.',
    // from the base up; the last one is the layer the user writes
    layers: [
      {
        name: 'Upkeep',
        text: 'Dependabot proposes updates in groups, a week after an upstream release. Caches, old runs and stale issues are cleaned on a schedule, and a daily doctor watches the site, the pins and the tokens.',
        files: ['.github/dependabot.yml', 'doctor.yml', 'cleanup.*.yml'],
      },
      {
        name: 'Delivery',
        text: 'A release is a note plus a signed tag. The workflow checks the note and creates the GitHub release from it, and the tag is the version people go get.',
        files: ['cd.yml', 'cd.hub.yml', 'docs/content/changelog/'],
      },
      {
        name: 'Documentation',
        text: 'A site built from docs/ on every push and deployed to GitHub Pages once you switch Pages on. You are reading the one the template ships.',
        files: ['docs/', 'cd.docs.yml'],
      },
      {
        name: 'Checks and tools',
        text: 'golangci-lint, govulncheck, the tidy and generate checks, and the tests on Go 1.26, Go 1.27 and the latest release. The tools are pinned once, with the tool directive.',
        files: ['ci.yml', '.golangci.yml', 'tools/go.mod', 'Makefile'],
      },
      {
        name: 'Your code',
        yours: true,
        text: 'module.go is the example. Replace it with the package you came here to write: everything under it already works.',
        files: ['module.go', 'module_test.go'],
      },
    ],
  },

  run: {
    eyebrow: 'The first push',
    title: 'Push once. Watch it run.',
    lead: 'The checks need no setup. The workflows are already in the repository you created, pinned to commits and scoped to the permissions they need. Switch GitHub Pages on, and the site ships too.',
    done: 'green',
    acts: [
      {
        name: 'push',
        command: 'git push origin main',
        steps: [
          { job: 'lint', note: 'golangci-lint, tidy, go generate' },
          { job: 'vulnerabilities', note: 'govulncheck' },
          { job: 'test · go 1.26', note: 'race detector on' },
          { job: 'test · go 1.27', note: 'race detector, coverage' },
          { job: 'test · latest', note: 'race detector on' },
          { job: 'docs', note: 'built, deployed once Pages is on' },
        ],
      },
      {
        name: 'tag',
        command: 'git push origin v0.1.0',
        steps: [
          { job: 'note', note: 'docs/content/changelog/v0.1.0.md, checked' },
          { job: 'release', note: 'a GitHub release from the note' },
          { job: 'version', note: 'go get your/module@v0.1.0' },
        ],
      },
    ],
  },

  // where a release goes after the tag: the channels of Hugs this template itself
  // ships through, with the commands their pages give; vX.Y.Z in a command is the
  // latest stable release
  reach: {
    eyebrow: 'Distribution',
    title: 'You build.\nHugs distributes.',
    lead: 'A release is not yet a delivery. Hugs packs each one for the channels people already install from, and gives the project a front door for people and their agents.',
    state: 'live for this template',
    home: 'https://hugs.octolab.net/go-module/',
    connect: '/docs/release/#in-a-repository-made-from-the-template',
    how: 'How to connect yours',
    note: 'These are the live pages of this template. In a repository made from it the workflow cd.hub.yml stays off until you connect it, and Hugs is not open to other makers yet: the owners of its hubs admit a repository.',
    channels: [
      { type: 'go', hue: 222, name: 'Go modules', what: 'The import path and its page', host: 'go.octolab.org', href: 'https://go.octolab.org/template/module/', command: 'go get go.octolab.org/template/module@vX.Y.Z' },
      { type: 'changelog', hue: 25, name: 'Changelog', what: 'An announcement of every release', host: 'changelog.octolab.org', href: 'https://changelog.octolab.org/catalog/go-module/' },
    ],
  },

  domain: {
    label: 'Make it yours',
    eyebrow: 'Make it yours',
    title: 'One command renames it.',
    lead: 'Type the import path of your module. The template rewrites go.mod and every import, installs the pinned tools and formats the code.',
    form: 'cube',
    params: { yours: 1 },
    view: { x: -0.53, y: -0.47, scale: 0.46, spin: 0.22 },
  },

  agents: {
    eyebrow: 'People and agents',
    title: 'Briefed for agents.',
    lead: 'An agent starts where you do. AGENTS.md tells it how the repository releases, what the checks expect and how to read the examples, so it ships the way you would.',
    points: [
      { name: 'AGENTS.md', text: 'The rules of the repository in one file: releases, the hubs, how to read the examples.' },
      { name: 'Checks that answer back', text: 'Every push is linted, scanned and tested, so an agent learns at once what it broke.' },
      { name: 'Agent skills', soon: true, text: 'Skills that create a project from the template and connect it for you.' },
    ],
    prompt: 'Create the private repository acme/money from the template octomation/go-module and name the module github.com/acme/money. Read AGENTS.md first. Add a Currency type with tests, run make test lint, and open a pull request.',
    trace: [
      'gh repo create acme/money --template octomation/go-module --private --clone',
      'cd money',
      './Taskfile init github.com/acme/money',
      'make test lint',
      'pull request opened, CI is running',
    ],
  },

  lineup: {
    eyebrow: 'The family',
    title: 'One family.\nThree places to start.',
    lead: 'The same checks, tools and release path at every stage. Each template carries the one before it and adds what its kind of project needs.',
  },

  final: {
    eyebrow: 'Ready when you are',
    title: 'The last block\nis yours.',
    lead: 'That is long enough to create a repository from this template and have its first CI run on the way.',
  },
}
