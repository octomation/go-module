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

## Edit the content

| Location | Purpose |
| --- | --- |
| `site.config.mjs` | What this site is: the description, the module path, the links |
| `landing/copy.mjs` | The words of the landing page, section by section |
| `landing/demo.jsx` | The scene only this template has: the rename builder |
| `content/docs/` | The documentation; `_meta.js` sets the groups and the order |
| `content/changelog/` | Release notes, one `vX.Y.Z.md` per tag; the site lists them by file name |
| `public/thumb.png`, `public/icon.svg` | The social card and the icon |
| `public/art/` | The renders on the family cards of the landing page |
| `site.mjs` | The public origin from `SITE_URL` |

A project made from the template rewrites the first three and the content.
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
| `kit/docs.jsx`, `kit/mdx.jsx` | The documentation shell, the release pages, the MDX components |
| `kit/styles/` | The styles; `tokens.css` holds the colours and the type |
| `app/` | The routes: `/`, `/docs/`, `/changelog/` and the 404 page |

The page works without WebGL and with reduced motion: the object is then a
still image, and every section shows its last frame.

The renders in `public/art/` were made with an image model from
screenshots of the object in each shape, asked for a studio render of
dark anodized blocks with the accent colour of the template in the seams.

`package.json` overrides a few transitive dependencies of Nextra 4.6.1;
`.github/self-control.md` lists every override, why it is there and when to
drop it.
