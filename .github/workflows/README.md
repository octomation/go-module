# GitHub Actions

| Workflow | Name | Runs on | Does |
| --- | --- | --- | --- |
| [ci](#ci) | Continuous integration | PR and push to main (Go files, `go.mod`, `Makefile`, `Taskfile`, lint config, the cd workflows, `AGENTS.md`, `README.md`, release notes, `docs/public/`), manual | Lint, tool pins, tests with coverage, the checks of the hubs |
| [cd](#cd) | Continuous delivery | `vX.Y.Z` tag | Check the note, publish the GitHub release, call the hubs |
| [hubs](#hubs) | Hubs | called by cd, manual | Link the release, announce it in the changelogs and publish the module to the hubs |
| [docs](#docs) | Documentation delivery | PR and push to main (`docs/`, `Taskfile`, `bin/lib/`, the local actions), manual, reusable | Build the site; deploy it to Pages from main |
| [tools](#tools) | Tools validation | PR and push to main (`tools/`, `Makefile`, the workflows, local actions and scripts, `go.mod`, `README.md`, `docs/content/`), monthly, manual | Install the tools module, check generated code, tool pins and tool vulnerabilities |
| [doctor](#doctor) | Repository doctor | daily, manual | Compare Pages with `.github/settings.json`, check the live site, the tool pins, the hub tokens and channel admission |
| [caches](#caches) | Workflow caches cleanup | monthly, manual | Delete all Actions caches |
| [warmup](#warmup) | Workflow caches warmup | after caches cleanup, manual | Refill the Go, tools and docs caches |
| [pulls](#pulls) | Pull request caches cleanup | PR closed, daily, manual | Delete the caches of closed PRs |
| [runs](#runs) | Workflow runs cleanup | monthly on day 2, manual | Delete completed runs, with a dry run |
| [stale](#stale) | Stale issues cleanup | daily, manual | Mark and close stale issues and PRs |

Schedules are in UTC: cleanups and the doctor at 06:00, checks at 07:00, monthly on day 1;
runs cleanup on day 2, so the runs of day 1 stay readable until then.

```mermaid
flowchart LR
  dev([developer]) -- PR / push main --> ci & docs & tools
  dev -- "git push origin vX.Y.Z" --> cd
  cron([schedule]) --> tools & doctor & caches & runs & stale & pulls
  caches -- completed --> warmup
  dev -- PR closed --> pulls
  cd --> release[(GitHub release)]
  cd --> hubs --> changelog[(octolab/changelog)] & maker[(octopot/kamil.samigullin.info)] & vanity[(octolab/vanity)]
  docs --> pages[(GitHub Pages)]
```

## Common ground

- Every action outside the owner's organization, `actions/*` included, is
  pinned to the full commit SHA of its release tag, with the tag in a
  trailing comment: `uses: owner/action@<sha> # v1.2.3`. A moved tag cannot
  change the code that runs with a token. Actions of `octomation/*` are
  pinned the way their hub skill writes them. Dependabot checks the
  `github-actions` ecosystem weekly and proposes updates a week after a
  release, the SHA and its comment together. Review upstream changes and the
  action contract before accepting an update.
- GitHub-hosted Ubuntu runners (`ubuntu-24.04`) supply the runtime the actions need.
- Go follows the two latest releases: `GO_VERSIONS` in the `Makefile` names
  them, the `go` line of `go.mod` is the older one, tests run on both and on
  `1.x`, and the other jobs use the newer one, except the vanity hub regions,
  which take `stable` so `vanity-action` can inspect any tag regardless of
  `go.mod`. `tools/go.mod`, every other `setup-go`, the matrices and the
  examples of `make go-X.Y` in the docs stay on them; `make tool-pins-check`
  holds them together.
- Workflow permissions default to `contents: read`; publishing and maintenance
  jobs request more explicitly.
- Every workflow except cd, the hubs, doctor and pulls ends with a `notify`
  job that posts to Slack. `SLACK_WEBHOOK` is optional: an empty value skips the
  notification. Commit messages and dispatch reasons reach the message
  through environment variables.

| Secret | Used by | Purpose |
| --- | --- | --- |
| `OCTOLAB_RELEASER_CLIENT_ID` | hubs, doctor | Client ID of the GitHub App "OctoLab Releaser" that writes to the hubs |
| `OCTOLAB_RELEASER_KEY` | hubs, doctor | Private key of that App |
| `SLACK_WEBHOOK` | all but cd, the hubs, doctor and pulls | Notifications, optional |

### Set up GitHub

Nothing here is stored in the repository, so a fresh repository, a fork or
a repository made from the template needs it once:

1. Settings → Pages → Source: **GitHub Actions**; the `github-pages`
   environment must allow deployments from main. Custom domain:
   `go-module.octolab.org`, declared as `pages.cname` in
   `.github/settings.json`, with Enforce HTTPS on. A repository made from
   the template declares its own domain there, or drops `cname` for the
   default one.
2. `OCTOLAB_RELEASER_CLIENT_ID` and `OCTOLAB_RELEASER_KEY`: secrets of the
   organization available to this repository, for the GitHub App installed
   on the hubs with Contents: Read and write and Variables: Read. Without
   them the jobs `changelog` and `vanity` of the hubs fail at minting their
   tokens.
3. The admission of the repository by the owners of the hubs: its id in
   `PUB_VANITY` and `PUB_CHANGELOG` of the `octolab` organization and in
   `PUB_CHANGELOG` of the `octopot` organization, for the changelog of the
   maker's site. The first refused publication prints the command.
4. Branch protection of main: require signed commits; `.github/settings.yml`
   cannot set it.

Then dispatch ci, tools and docs, and run doctor after the first Pages
deployment. Do not dispatch the cleanups to try them out: they delete data.

## ci

[ci.yml](ci.yml) keeps the main branch green.

```mermaid
flowchart LR
  lint[lint: golangci-lint, fast-check, tool pins]
  test[test: matrix of Go versions, coverage report as an artifact]
  hub[hub-check: check of changelog-action and vanity-action]
  lint & test & hub --> notify[notify]
```

- Runs on PRs and pushes to main that touch Go code, `go.mod`, `Makefile`,
  `Taskfile`, the lint configuration, the cd workflows, `AGENTS.md`,
  `README.md`, the release notes, `docs/public/` or the workflow itself;
  manually.
- The coverage report stays an artifact of the run: it is uploaded to no
  service.
- `hub-check` runs `command: check` of every hub action of the repository
  offline from `github.event_path`: the newest release note for the changelog,
  and the module and its card for the vanity showcase. Its regions belong to
  the hub skills.
- PRs get no notification.

## cd

[cd.yml](cd.yml) publishes a release from a tag.

```mermaid
flowchart LR
  tag([push vX.Y.Z tag]) --> release[release: check the note, create the GitHub release]
  release --> hub[hub: call cd.hub.yml: announce and publish]
```

- **A release is a note plus a tag.** Write `docs/content/changelog/<tag>.md`
  with the first heading `# vX.Y.Z — Slogan.`, then tag the commit on main
  with a signed annotated tag and push it. Prerelease tags run nothing.
- The job `release` checks the note with `octomation/changelog-action` and
  creates the GitHub release with its title and body; a release that exists
  is kept.
- The job `hub` calls [cd.hub.yml](cd.hub.yml) with the tag, in this
  repository only: the hubs announce the release and publish the card.
- The jobs and their regions are written by the hub skills of the Hugs
  plugin; edit outside the regions only.

## hubs

[cd.hub.yml](cd.hub.yml) links and publishes the module to the hubs.

```mermaid
flowchart LR
  tag[tag: the given or the latest stable tag] --> links[links: changelog and vanity facts]
  links --> changelog[changelog: announce in octolab/changelog and octopot/kamil.samigullin.info]
  links --> vanity[vanity: publish to octolab/vanity]
```

- `changelog` announces the release in every row of its matrix,
  `octolab/changelog` and the changelog of the maker's site,
  `octopot/kamil.samigullin.info`, each row a job with its own token of the
  App, `hub / Changelog (<owner>/<repo>)` in the run of the release and
  `Changelog (<owner>/<repo>)` in a run by hand. It keeps the links as the
  neighbours of the announcement: a link is a fact of the tag, not a proof
  of its card, so a card its showcase refuses still stays a neighbour. It
  runs only when the job `links` succeeds, because an announcement is
  written once; a link step that fails leaves its link out, and the
  announcement goes out without that neighbour for good. Rerun the failed
  jobs when an announcement fails after the release is out.
- `vanity` writes the entry of `go.octolab.org/template/module` and its card
  into `octolab/vanity` with `octomation/vanity-action`, with the facts the
  other channels of the release give.
- Run it by hand to bring a card up to date without a release, or to
  announce a released tag that has no announcement yet and holds its note
  in the tagged commit; an empty tag means the latest stable release. An
  announcement that exists is left as it is.
- Without the App secrets the jobs `changelog` and `vanity` fail at minting
  their tokens: their regions have no check of them.
- The file belongs to the hub skills: the regions between `# hub:` markers,
  all but `hub:publish:changelog`, are rewritten on every run of a skill.
  That region is kept by hand, as the changelog skill v0.4.1 does not
  connect this layout: it refuses this project and writes nothing until
  octomation/changelog-action#11 is released. A repository made from the
  template edits its rows by hand or deletes the job, and with it the
  regions `hub:link:changelog` and `hub:check:changelog`.

## docs

[cd.docs.yml](cd.docs.yml) builds the Nextra site and deploys it to GitHub Pages.

```mermaid
flowchart LR
  build[build: npm ci, static export with BASE_PATH and SITE_URL] --> deploy{main, not a PR?}
  deploy -- yes --> pages[(GitHub Pages)]
  deploy -- no --> skip([artifact only])
  build & pages --> notify[notify]
```

- Runs on PRs and pushes to main that touch `docs/`, `Taskfile`, `bin/lib/`,
  the local actions or the workflow itself; manually; as a reusable workflow.
- On main, `BASE_PATH` and `SITE_URL` come from the Pages configuration; PR
  builds read them from the Pages API, or use the default Pages address.
- No `CNAME` file is needed: a custom domain is set in Settings → Pages. The
  domain is baked into the build, so rebuild after changing it; the doctor
  catches a site built for another domain.
- A deployment from main runs to the end; other refs only build, and a newer
  run cancels theirs.

## tools

[tools.yml](tools.yml) keeps the tools module installable and its generated code in sync.

```mermaid
flowchart LR
  install[make tools, one binary per tool directive] --> tidy[go-tools-tidy, generate, git-check] --> pins[tool-pins-check, script tests] --> check[go-tools-check: verify, govulncheck tool] --> notify[notify]
```

- Runs on PRs and pushes to main that touch `tools/**.go`, `tools/go.mod`,
  `tools/go.sum`, the `Makefile`, the workflows, the local actions,
  `.github/scripts/`, `go.mod`, `README.md` or `docs/content/`: every file
  the pins are read from; monthly; manually.
- `make tool-pins-check` catches what `make go-tools-update` leaves behind:
  the golangci-lint version the lint step passes to its action must be the
  one `tools/go.mod` requires, every Go version of `go.mod`, `tools/go.mod`,
  the workflows and the docs must be on a line of `GO_VERSIONS`, the test
  matrix of ci must test each of those lines, and a `matrix.go` condition
  must match an entry of its matrix. It runs here before the scan, in ci and in
  the doctor.
- The vulnerability scan of the tools fails only this workflow, never CI.

## doctor

[doctor.yml](doctor.yml) compares the repository with GitHub; `make doctor`
runs the same checks locally, except the tokens.

```mermaid
flowchart LR
  settings[Pages settings vs settings.json] --> smoke[live site over HTTPS] --> pins[tool pins] --> preflight[Releaser credentials] --> tokens[mint the token of each hub] --> admission[verify channel admission]
```

- Daily and manual: a Pages domain change triggers no workflow, so a site
  built for the old domain is caught here. Each problem is printed with what
  to fix and where.
- [pages.mjs](../scripts/pages.mjs) checks that Pages builds from GitHub
  Actions with the domain and the HTTPS enforcement of
  `.github/settings.json`, and that the site serves its pages, assets and its
  own 404 over HTTPS only, names itself by that address, and the default
  address redirects to the domain.
- Minting a token for `octolab/vanity`, `octolab/changelog` and
  `octopot/kamil.samigullin.info` proves the App is still installed on each
  with access, and the admission step verifies `PUB_VANITY` and
  `PUB_CHANGELOG` by `GITHUB_REPOSITORY_ID` and `owner/repo` label (failing on
  missing admission or a stale label); without the secrets it warns and skips
  them.

## caches

[cleanup.caches.yml](cleanup.caches.yml) deletes every Actions cache with the built-in GitHub CLI.

```mermaid
flowchart LR
  delete["gh cache delete --all"] --> notify[notify]
  delete -. completed .-> warmup([warmup])
```

## warmup

[warmup.caches.yml](warmup.caches.yml) refills the caches right after a cleanup.

```mermaid
flowchart LR
  deps[Go modules] & tools[tools module] & docs[docs npm cache] --> notify[notify]
```

- The keys match the consumers: the Go matrix of ci and the job deps key
  on `go.mod`, the default of setup-go; the lint and tools jobs on
  `tools/go.sum`; the docs build on `docs/package-lock.json`.

## pulls

[cleanup.pulls.yml](cleanup.pulls.yml) deletes the caches of a pull request once
it is closed: they are scoped to `refs/pull/<n>/merge` and of no use after it,
but count against the 10GB quota. It runs on `pull_request_target`, which keeps
a writable token when Dependabot closes its own PR, and checks out no code.
A run still in progress when its PR closes saves its caches afterwards, so a
daily run sweeps the caches of every PR that is no longer open.
It has no `notify` job, as it runs on every closed PR.

## runs

[cleanup.runs.yml](cleanup.runs.yml) deletes completed workflow runs, without count retention. A scheduled run keeps the runs of the last 7 days, so the runs of a fresh release stay readable and can be run again; a manual run keeps none.

```mermaid
flowchart LR
  delete[delete completed runs] --> notify[notify]
```

- To clear the history, run it with `pattern: All` and `dry_run` unchecked;
  a manual run defaults to its own runs. Scheduled runs also target all workflows, Dependabot included.
  Active runs, including this one, remain.
- The upstream action also deletes orphaned runs of workflows that no longer
  exist, whatever their status or the selected workflow.

## stale

[cleanup.stale.yml](cleanup.stale.yml) marks inactive issues and PRs, then closes them.

```mermaid
flowchart LR
  check[mark and close stale issues and PRs] --> notify[notify]
```

- Issues and PRs with an assignee, a milestone or `status: pending` are exempt.
- [.github/integrations/stale/stale.yml](../integrations/stale/stale.yml) keeps
  the settings of the retired Stale app for reference; nothing reads it.

## Local checks

```sh
make tools
make lint test
make fast-check
make go-tools-tidy generate git-check
make tool-pins-check go-tools-check
node --test .github/scripts/*.test.mjs
actionlint
make doctor
```
