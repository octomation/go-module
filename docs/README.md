# Typical Go module site

The site of the template: a landing page, the documentation and the release
notes. It is built with Nextra 4 on Next.js and deployed to GitHub Pages.
The theme is the site's own: `kit/` holds it, and the three templates of
the family (`go-module`, `go-tool`, `go-service`) carry the same copy.

## Run locally

Use Node.js 24, the CI version. From the repository root:

```sh
./Taskfile docs npm ci
./Taskfile docs dev
```

Open the local URL printed by Next.js, normally <http://localhost:3000>.

The rail at the top of every page leads to the other two templates. To
try the move between local copies of the three sites, give each its own
port and name all the addresses; for this one:

```sh
export FAMILY_ORIGINS="go-module=http://localhost:3001/,go-tool=http://localhost:3002/,go-service=http://localhost:3003/"
./Taskfile docs npx --no-install next dev -p 3001
```

## Build

```sh
TARGET=static SITE_URL=https://go-module.octolab.org/ ./Taskfile docs build
```

Static output is written to `docs/dist/`. `SITE_URL` is required. When
hosting under a path, as on the default `octomation.github.io/go-module/`,
add `BASE_PATH=/go-module` and put the path into `SITE_URL` as well:
`SITE_URL=https://octomation.github.io/go-module/`. The
[Pages workflow](../.github/workflows/cd.docs.yml) supplies both from the
Pages configuration, or for the default address while the repository has no
Pages site yet.

Under `BASE_PATH` the site's `robots.txt` is not at the root of the host, so
search engines do not read it; submit `sitemap.xml` in Search Console instead.

Next to every page the build writes its Markdown twin `index.md` and the
record of its facts `index.json`, and `/llms.txt` lists the twins. A static
build ends with `kit/agents/check.mjs`: it fails when a twin or a record
disagrees with the HTML, or when a local link of a page, of a twin or of
`llms.txt` leads nowhere. Run it alone on a finished export with
`SITE_URL=… BASE_PATH=… node kit/agents/check.mjs dist` from `docs/`.
Each command of a record names its section, and the tab it stands in among
the other tabs, which are ways to choose from. Without scripts every tab of
`<Tabs>` shows under its label.

## Edit the content

| Location | Purpose |
| --- | --- |
| `site.config.mjs` | What this site is: the description, the module path, the links, the create command and what it does |
| `landing/copy.mjs` | The words of the landing page, section by section |
| `landing/demo.jsx` | The scene only this template has: the rename builder |
| `content/docs/` | The documentation; `_meta.js` sets the groups and the order |
| `content/changelog/` | Release notes, one `vX.Y.Z.md` per tag; the site lists them by file name, and may have none |
| `public/thumb.png`, `public/icon.svg` | The social card and the icon |
| `public/art/` | The renders on the family cards of the landing page |
| `site.mjs` | The public origin from `SITE_URL` |

A project made from the template rewrites the first three and the content.

A command never names a release by hand. Write `vX.Y.Z` for the latest stable
release: in a command of `landing/copy.mjs`, and in the documentation inside
`<Pinned>`, the build puts the version of the newest stable note of
`content/changelog` whose tag the build has in its place, never a pre-release.
With no such tag, `go get` takes `@latest` and the others keep `vX.Y.Z`.
`<Release />` is that version in a sentence.

A note is a release once its tag is in the build: only then the site marks it
latest and links its GitHub release and the changes since the release before.
Every release page opens with a notice that the note is a record of its day
and leads to the first page of the documentation. A project made from the
template keeps the notes of the template without their tags: delete them, or
keep them as its history.

A page of the documentation can name the cases where an agent stops: the list
`stop_if` of its front matter, each item a `condition` and an `action`.
`<StopIf rules={metadata.stop_if} />` shows it on the page, and its twins carry
the same words; `content/docs/agents.mdx` is the example. `<RepoFile path="AGENTS.md" />`
links a file of the repository on its default branch.
Remove the key `reach` from `landing/copy.mjs` to leave out the section about
the hubs: the page then goes from the first push straight to the next scene.

## The kit

| Location | Purpose |
| --- | --- |
| `kit/family.mjs` | The three templates: names, colours, shapes, addresses |
| `kit/three/` | The object of the landing page: 125 blocks and the shapes they take |
| `kit/stage.jsx` | The canvas behind the page and the scenes that direct it |
| `kit/landing.jsx` | The sections of the landing page |
| `kit/chrome.jsx` | The bar, the family rail, the command palette, the footer |
| `kit/commands/` | Commands pinned to the latest stable release, the names of the copy buttons |
| `kit/ld/` | The JSON-LD of each kind of page and the entries of the feed |
| `kit/docs.jsx`, `kit/mdx.jsx` | The documentation shell, the release pages, the MDX components |
| `kit/agents/` | What an agent reads: the twins `index.md` and `index.json` of every page, `/llms.txt`, and the check of the build that compares them with the HTML |
| `kit/styles/` | The styles; `tokens.css` holds the colours and the type |
| `app/` | The routes: `/`, `/docs/`, `/changelog/` and the 404 page; the twins of each page, `/llms.txt`, `robots.txt`, `sitemap.xml` and the feed `/changelog/feed.xml` |
| `public/schema/` | The JSON Schema of the records `index.json` |

The page works without WebGL and with reduced motion: the object is then a
still image, and every section shows its last frame.

The renders in `public/art/` were made with an image model from
screenshots of the object in each shape, asked for a studio render of
dark anodized blocks with the accent colour of the template in the seams.

`package.json` overrides a few transitive dependencies of Nextra 4.6.1;
`.github/self-control.md` lists every override, why it is there and when to
drop it.
