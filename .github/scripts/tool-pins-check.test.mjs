import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { toolPins } from './tool-pins-check.mjs'

const script = resolve('.github/scripts/tool-pins-check.mjs')
// A repository whose pins agree, in the forms the workflows use; each test
// overrides some of its files.
const agreed = {
  'go.mod': 'module example.com/app\n\ngo 1.26.0\n\nrequire github.com/spf13/cobra v1.8.0\n',
  'tools/go.mod': [
    'module tools', '', 'go 1.26.0', '',
    'tool (', '\tgithub.com/golangci/golangci-lint/v2/cmd/golangci-lint', '\tgithub.com/goreleaser/goreleaser/v2', ')', '',
    'require (',
    '\tgithub.com/golangci/golangci-lint/v2 v2.14.0 // indirect',
    '\tgithub.com/goreleaser/goreleaser/v2 v2.18.2 // indirect',
    ')', '',
  ].join('\n'),
  '.github/workflows/ci.yml': `jobs:
  lint:
    steps:
      - name: Set up Go environment
        uses: actions/setup-go@v7.0.0
        with:
          go-version: 1.27.x
          check-latest: true
      - name: Run linter
        uses: golangci/golangci-lint-action@v9.3.0
        with:
          version: v2.14.0
          args: --fast-only
      - name: Set up Node.js environment
        uses: actions/setup-node@v7.1.0
        with: { node-version: 24, package-manager-cache: false }
  test:
    strategy:
      matrix:
        go:
          - 1.x
          - 1.26.x
          - 1.27.x
    steps:
      - uses: actions/setup-go@v7.0.0
        with:
          go-version: '\${{ matrix.go }}'
      - name: Run tests with coverage report
        run: make test-with-coverage
        if: matrix.go == '1.27.x'
`,
  '.github/workflows/cd.yml': `jobs:
  release:
    steps:
      - name: Publish the release
        uses: goreleaser/goreleaser-action@v7.3.0
        env:
          GITHUB_TOKEN: \${{ github.token }}
        with:
          distribution: goreleaser
          version: v2.18.2
          args: release --clean
      - uses: actions/setup-node@v7.1.0
        with:
          node-version: 24
`,
  'Makefile': 'GO_VERSIONS   = 1.26 1.27\n',
  'README.md': 'Install the latest release with Go 1.26 or newer.\n',
  'docs/content/guide.mdx': 'Build it with Go 1.26 or newer.\n',
  'docs/content/changelog/v0.1.0.md': 'Requires Go 1.25 or newer.\n',
}

function fixture(files, fn) {
  const cwd = mkdtempSync(join(tmpdir(), 'tool-pins-'))
  try {
    for (const [file, text] of Object.entries({ ...agreed, ...files })) {
      if (text === null) continue
      mkdirSync(dirname(join(cwd, file)), { recursive: true })
      writeFileSync(join(cwd, file), text)
    }
    const run = () => spawnSync(process.execPath, [script, cwd], { encoding: 'utf8' })
    fn({ cwd, run })
  } finally { rmSync(cwd, { recursive: true, force: true }) }
}

const bump = (file, from, to) => ({ [file]: agreed[file].replaceAll(from, to) })

test('agreeing pins pass and are counted', () => fixture({}, ({ cwd, run }) => {
  assert.deepEqual(toolPins(cwd), {
    errors: [],
    summary: 'Go 1.26 (5), goreleaser v2.18.2 (1), Go 1.27 (3), golangci-lint v2.14.0 (1), Node.js 24 (2)',
  })
  const result = run()
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, 'tool-pins: Go 1.26 (5), goreleaser v2.18.2 (1), Go 1.27 (3), golangci-lint v2.14.0 (1), Node.js 24 (2)\n')
}))

test('a tool moved in tools/go.mod fails every action that pins the old release', () => fixture({
  ...bump('tools/go.mod', 'v2.18.2', 'v2.18.3'),
}, ({ cwd, run }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    '.github/workflows/cd.yml:10: goreleaser v2.18.2, tools/go.mod requires github.com/goreleaser/goreleaser/v2 v2.18.3',
  ])
  const result = run()
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.equal(result.stderr, 'tool-pins: .github/workflows/cd.yml:10: goreleaser v2.18.2, tools/go.mod requires github.com/goreleaser/goreleaser/v2 v2.18.3\n')
}))

test('a new major version of a tool is found by its module path', () => fixture({
  ...bump('tools/go.mod', 'github.com/goreleaser/goreleaser/v2 v2.18.2', 'github.com/goreleaser/goreleaser/v3 v3.0.0'),
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    '.github/workflows/cd.yml:10: goreleaser v2.18.2, tools/go.mod requires github.com/goreleaser/goreleaser/v3 v3.0.0',
  ])
}))

test('a new Go line drops the oldest one: every Go version left on it fails', () => fixture({
  ...bump('go.mod', 'go 1.26.0', 'go 1.27.0'),
  'Makefile': 'GO_VERSIONS = 1.27 1.28\n',
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    'Makefile:1: GO_VERSIONS has 1.28, and the test matrix of .github/workflows/ci.yml does not test it; add 1.28.x',
    'tools/go.mod:3: go 1.26.0, the supported Go lines are 1.27, 1.28',
    '.github/workflows/ci.yml:22: Go 1.26.x in the matrix, the supported Go lines are 1.27, 1.28; use 1.27.x or 1.28.x',
    'README.md:1: "Go 1.26 or newer", go.mod is on Go 1.27',
    'docs/content/guide.mdx:1: "Go 1.26 or newer", go.mod is on Go 1.27',
  ])
}))

test('go.mod sets the oldest of the supported Go lines', () => {
  fixture({ 'Makefile': 'GO_VERSIONS = 1.25 1.26 1.27\n' }, ({ cwd }) => {
    assert.deepEqual(toolPins(cwd).errors, [
      'Makefile:1: GO_VERSIONS 1.25 1.26 1.27 starts at 1.25, the Go line of go.mod is 1.26',
      'Makefile:1: GO_VERSIONS has 1.25, and the test matrix of .github/workflows/ci.yml does not test it; add 1.25.x',
    ])
  })
  fixture({ 'Makefile': 'GO_VERSIONS = 1.27\n' }, ({ cwd }) => {
    assert.deepEqual(toolPins(cwd).errors.filter((e) => /^(go|tools\/go)\.mod|^Makefile/.test(e)), [
      'go.mod:3: go 1.26.0, the supported Go line is 1.27',
      'Makefile:1: GO_VERSIONS 1.27 starts at 1.27, the Go line of go.mod is 1.26',
      'tools/go.mod:3: go 1.26.0, the supported Go line is 1.27',
    ])
  })
})

test('a toolchain line and a list of Go versions in the Makefile follow go.mod', () => fixture({
  'go.mod': `${agreed['go.mod']}\ntoolchain go1.28.1\n`,
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, ['go.mod:7: toolchain 1.28.1, the supported Go lines are 1.26, 1.27'])
}))

test('floating, missing and unpinned versions fail', () => fixture({
  ...bump('.github/workflows/ci.yml', `        with:
          version: v2.14.0
          args: --fast-only`, `        with: { args: --fast-only }`),
  ...bump('.github/workflows/cd.yml', 'version: v2.18.2', "version: '~> v2'"),
  'tools/go.mod': agreed['tools/go.mod'].replace('1.27.1', '1.27.1\n\ntoolchain go1.27.2'),
  '.github/workflows/docs.yml': `jobs:
  build:
    steps:
      - uses: actions/setup-go@v7.0.0
        with: { go-version: stable }
      - uses: actions/setup-node@v7.1.0 # pinned by hand
        with:
          # the docs build needs the next major
          node-version: '26'
`,
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    '.github/workflows/cd.yml:10: goreleaser ~> v2, tools/go.mod requires github.com/goreleaser/goreleaser/v2 v2.18.2',
    '.github/workflows/ci.yml:10: golangci/golangci-lint-action without a version installs the latest golangci-lint; pin v2.14.0 from tools/go.mod',
    '.github/workflows/docs.yml:5: go-version stable, the supported Go lines are 1.26, 1.27; pin 1.27.x',
    '.github/workflows/docs.yml:9: node-version 26, the other workflows use 24',
  ])
}))

test('the inputs of a step are read before its uses key too', () => fixture({
  '.github/workflows/lint.yml': `jobs:
  lint:
    steps:
      - name: Run linter
        with:
          version: v2.13.0
        uses: golangci/golangci-lint-action@v9.3.0
      - uses: actions/checkout@v7.0.1
        with:
          version: v0.0.1
`,
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    '.github/workflows/lint.yml:6: golangci-lint v2.13.0, tools/go.mod requires github.com/golangci/golangci-lint/v2 v2.14.0',
  ])
}))

test('flow matrices, reversed comparisons and comments are read as YAML', () => fixture({
  '.github/workflows/matrix.yml': `jobs:
  inline:
    strategy:
      matrix: { go: ['1.x', '1.26.x'] }
  scalar:
    strategy:
      matrix: { os: ubuntu-24.04, go: 1.21.x }
  multiline:
    strategy:
      matrix:
        go: [
          '1.x',
          '1.25.x'
        ]
    steps:
      # was: matrix.go == '1.24.x'
      - run: make test # matrix.go == '1.23.x'
        if: \${{ '1.22.x' == matrix.go }}
      - run: make test
        if: \${{ inputs.reason != 'see #175' || matrix.go == '1.20.x' }}
  mapped:
    strategy:
      matrix:
        include:
          - {
              go: '1.27.x',
              os: ubuntu-24.04
            }
          - {
              os: macos-15,
              go: '1.19.x'
            }
`,
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    '.github/workflows/matrix.yml:7: Go 1.21.x in the matrix, the supported Go lines are 1.26, 1.27; use 1.26.x or 1.27.x',
    '.github/workflows/matrix.yml:13: Go 1.25.x in the matrix, the supported Go lines are 1.26, 1.27; use 1.26.x or 1.27.x',
    ".github/workflows/matrix.yml:18: matrix.go == '1.22.x' matches no Go of the matrix of its job",
    '.github/workflows/matrix.yml:18: Go 1.22.x in the matrix, the supported Go lines are 1.26, 1.27; use 1.26.x or 1.27.x',
    ".github/workflows/matrix.yml:20: matrix.go == '1.20.x' matches no Go of the matrix of its job",
    '.github/workflows/matrix.yml:20: Go 1.20.x in the matrix, the supported Go lines are 1.26, 1.27; use 1.26.x or 1.27.x',
    '.github/workflows/matrix.yml:31: Go 1.19.x in the matrix, the supported Go lines are 1.26, 1.27; use 1.26.x or 1.27.x',
  ])
}))

test('GO_VERSIONS is read as make reads it, without comments', () => {
  fixture({ 'Makefile': 'GO_VERSIONS = 1.27\nGO_VERSIONS += 1.26 # 1.25\nGO_VERSIONS ?= 1.25\n' }, ({ cwd }) => {
    assert.deepEqual(toolPins(cwd).errors, [])
  })
  fixture({ 'Makefile': 'GO_VERSIONS = 1.26 1.27\nGO_VERSIONS := 1.25 1.26 1.27 # TODO: 1.26 1.27\n' }, ({ cwd }) => {
    assert.deepEqual(toolPins(cwd).errors, [
      'Makefile:2: GO_VERSIONS 1.25 1.26 1.27 starts at 1.25, the Go line of go.mod is 1.26',
      'Makefile:2: GO_VERSIONS has 1.25, and the test matrix of .github/workflows/ci.yml does not test it; add 1.25.x',
    ])
  })
})

test('an action needs its tool in tools/go.mod', () => fixture({
  ...bump('tools/go.mod', '\tgithub.com/golangci/golangci-lint/v2 v2.14.0 // indirect\n', ''),
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    '.github/workflows/ci.yml:10: golangci/golangci-lint-action installs golangci-lint, but tools/go.mod does not require github.com/golangci/golangci-lint',
  ])
}))

test('an optional tool out of tools/go.mod keeps the version of its action', () => fixture({
  ...bump('tools/go.mod', '\tgithub.com/goreleaser/goreleaser/v2 v2.18.2 // indirect\n', ''),
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd), {
    errors: [],
    summary: 'Go 1.26 (5), Go 1.27 (3), golangci-lint v2.14.0 (1), Node.js 24 (2)',
  })
}))

test('every supported Go line is tested by a matrix', () => fixture({
  ...bump('.github/workflows/ci.yml', '          - 1.26.x\n', ''),
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, ['Makefile:1: GO_VERSIONS has 1.26, and the test matrix of .github/workflows/ci.yml does not test it; add 1.26.x'])
}))

test('a condition on matrix.go tests nothing, and nor does another matrix', () => fixture({
  ...bump('.github/workflows/ci.yml', '          - 1.27.x\n', ''),
  '.github/workflows/warmup.yml': 'jobs:\n  deps:\n    strategy:\n      matrix:\n        go: [ 1.x, 1.26.x, 1.27.x ]\n',
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    'Makefile:1: GO_VERSIONS has 1.27, and the test matrix of .github/workflows/ci.yml does not test it; add 1.27.x',
    ".github/workflows/ci.yml:29: matrix.go == '1.27.x' matches no Go of the matrix of its job",
  ])
}))

test('a matrix of floating versions only tests no supported line', () => fixture({
  ...bump('.github/workflows/ci.yml', '          - 1.26.x\n          - 1.27.x\n', ''),
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    'Makefile:1: GO_VERSIONS has 1.26, and the test matrix of .github/workflows/ci.yml does not test it; add 1.26.x',
    'Makefile:1: GO_VERSIONS has 1.27, and the test matrix of .github/workflows/ci.yml does not test it; add 1.27.x',
    ".github/workflows/ci.yml:28: matrix.go == '1.27.x' matches no Go of the matrix of its job",
  ])
}))

test('a condition is met by the matrix of its own job, floating values too', () => fixture({
  '.github/workflows/jobs.yml': [
    'jobs:',
    '  test:',
    '    strategy:',
    '      matrix:',
    '        go: [ 1.x, 1.26.x ]',
    '    steps:',
    "      - if: matrix.go == 'stable'",
    '        run: true',
    '  other:',
    '    strategy:',
    '      matrix:',
    '        go: [ 1.27.x ]',
    '    steps:',
    "      - if: matrix.go == '1.26.x'",
    '        run: true',
    "      - if: matrix.go == '1.27.x'",
    '        run: true',
    '',
  ].join('\n'),
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    ".github/workflows/jobs.yml:7: matrix.go == 'stable' matches no Go of the matrix of its job",
    ".github/workflows/jobs.yml:14: matrix.go == '1.26.x' matches no Go of the matrix of its job",
  ])
}))

test('the examples of the Docker targets follow GO_VERSIONS', () => fixture({
  'README.md': '$ make go-1.26 # or go-1.27\n# GOVERSION:   1.25.9\n',
  'docs/content/guide.mdx': '$ make go-1.24\n',
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    'README.md:2: "GOVERSION:   1.25.9", the supported Go lines are 1.26, 1.27',
    'docs/content/guide.mdx:1: "go-1.24", the supported Go lines are 1.26, 1.27',
  ])
}))

test('a go.mod without a go line cannot be checked', () => fixture({ 'go.mod': 'module example.com/app\n' }, ({ run }) => {
  const result = run()
  assert.equal(result.status, 1)
  assert.equal(result.stderr, 'tool-pins: go.mod: no go line to check the Go versions against\n')
}))

test('go-version stable passes only inside closed vanity hub regions', () => fixture({
  '.github/workflows/ci.yml': `${agreed['.github/workflows/ci.yml']}
  hub-check:
    steps:
      # hub:check:vanity v1
      - name: Set up Go for vanity
        uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
          cache: false
      - name: Check vanity
        uses: octomation/vanity-action@v0.4.1
      # /hub:check:vanity
`,
  '.github/workflows/cd.hub.yml': `jobs:
  links:
    steps:
      # hub:link:vanity v1
      - name: Set up Go for vanity
        uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
          cache: false
      - name: Link vanity
        uses: octomation/vanity-action@v0.4.1
      # /hub:link:vanity
  # hub:publish:vanity v1
  vanity:
    steps:
      - uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
          cache: false
      - uses: octomation/vanity-action@v0.4.1
  # /hub:publish:vanity
`,
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd), {
    errors: [],
    summary: 'Go 1.26 (5), goreleaser v2.18.2 (1), Go 1.27 (3), golangci-lint v2.14.0 (1), Node.js 24 (2)',
  })
}))

test('go-version stable still fails in normal jobs, other hub regions, or malformed vanity regions', () => fixture({
  '.github/workflows/ci.yml': `${agreed['.github/workflows/ci.yml']}
  hub-check:
    steps:
      # hub:check:changelog v1
      - uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
      # /hub:check:changelog
      # hub:check:vanity v1
      - uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
      - uses: actions/setup-go@v7.1.0
        with:
          go-version: 1.x
      - uses: actions/setup-go@v7.1.0
        with:
          go-version: oldstable
      # /hub:check:vanity
  build:
    steps:
      - name: Set up Go
        uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
`,
  '.github/workflows/cd.hub.yml': `jobs:
  unclosed:
    steps:
      # hub:link:vanity v1
      - uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
  mismatched:
    steps:
      # hub:publish:vanity v1
      - uses: actions/setup-go@v7.1.0
        with:
          go-version: stable
      # /hub:check:vanity
`,
}, ({ cwd }) => {
  assert.deepEqual(toolPins(cwd).errors, [
    '.github/workflows/cd.hub.yml:7: go-version stable, the supported Go lines are 1.26, 1.27; pin 1.27.x',
    '.github/workflows/cd.hub.yml:13: go-version stable, the supported Go lines are 1.26, 1.27; pin 1.27.x',
    '.github/workflows/ci.yml:37: go-version stable, the supported Go lines are 1.26, 1.27; pin 1.27.x',
    '.github/workflows/ci.yml:45: go-version 1.x, the supported Go lines are 1.26, 1.27; pin 1.27.x',
    '.github/workflows/ci.yml:48: go-version oldstable, the supported Go lines are 1.26, 1.27; pin 1.27.x',
    '.github/workflows/ci.yml:55: go-version stable, the supported Go lines are 1.26, 1.27; pin 1.27.x',
  ])
}))
