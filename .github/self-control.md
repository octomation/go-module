# Self-control

Open checks that outlive a working session: things to look at later, decisions
that are waiting, and follow-ups that still need an issue. Each item says when
to look, what proves it and what to do if it fails. An item is removed once it
is proven or moved into an issue.

## Watch

- [ ] **After the first deploy of these changes**: Documentation delivery
  builds the Nextra 4 site for the custom domain `go-module.octolab.org`,
  without a base path. Proven when https://go-module.octolab.org/ serves the
  site and its links stay on the domain, when http://go-module.octolab.org/
  and https://octomation.github.io/go-module/ redirect to it, and when the
  Repository doctor is green.
- [ ] **When the skills of octomation/go-module#575 are written**: they
  prepare a repository made from the template, not only start it: its own
  domain in `.github/settings.json` and GitHub Pages for the doctor and the
  documentation delivery, the secrets and admissions of the hubs, the
  groups of Dependabot. Until then such a repository goes red where a step
  has nothing set up to work with (octomation/go-module#130). Proven when a
  fresh repository made from the template and prepared by the skills is
  green in every workflow, and the skills name what only a person can set.
- [ ] **File an issue**: find a replacement for Codecov, whose upload the
  template no longer runs: a repository made from the template has neither a
  Codecov project nor its token, so the upload did not work there, and the old
  step only left the failure in the log of a job that passed. The replacement
  reports coverage in such a repository without a project or a token of its
  own, also at the level of a skill in octomation/maintainer. The test job
  still keeps the coverage report as an artifact.
- [ ] **When octolab/hugs#94 is released**: run connect of the hub skills
  again and drop what the template keeps by hand outside their regions: the
  condition on `github.repository` of the job `hub` in `cd.yml` and of the
  job `hub-check` in `ci.yml`. Proven when the skills write the condition
  themselves and report the regions up to date.
- [ ] **When octomation/changelog-action#10 is released**: run connect of
  the changelog skill again and drop the glob `.github/workflows/cd*.yml`
  that the paths filters of `ci.yml` keep by hand in place of the names of
  the release workflows. Proven when connect accepts the names and reports
  the workflows up to date.
- [ ] **Before the tag v1.1.0, once the Hugs integration is on main**: run
  the workflow Hubs by hand for v1.0.1, first to see that it passes, then to
  see it on the shelf: the card of the module in octolab/vanity names v1.0.1
  and links its GitHub release. Push the note of v1.1.0 only after that run
  is green, and never while it runs. A refused publish goes into an issue
  with its log and holds v1.1.0 back.
- [ ] **File an issue**: announce a released tag in octolab/changelog and
  octopot/kamil.samigullin.info. The job `changelog` of `cd.yml` runs only
  in the run that releases the tag, and the workflow Hubs does not announce,
  so v1.0.1, released before the Hugs integration, has no announcement yet,
  while the run of Hubs for it gives the card of the module a link to that
  announcement.
- [ ] **On the stable release v1.1.0, the first through `cd.hub.yml`, tagged
  by the owner with a signed annotated tag, `git tag -s`**: check what the
  release published, not that its jobs are green:
  - the GitHub release is titled by the first heading of
    `docs/content/changelog/v1.1.0.md` and carries the rest of the note as
    its body;
  - proxy.golang.org serves `go.octolab.org/template/module@v1.1.0`, and the
    card of the module on go.octolab.org names that version;
  - octolab/changelog and octopot/kamil.samigullin.info announce the
    release, each record links the GitHub release and the site of the
    project, and the banner of the site links the GitHub release.

  Without the credentials of the Releaser app the job `changelog` ends green
  and publishes nothing, and the job `vanity` fails at minting its token:
  look at the records in the showcases. vanity-action refuses a tag GitHub
  does not verify. A refused publish goes into an issue with its log; the
  job reruns alone.
- [ ] **After the first scheduled runs of the maintenance workflows**: the
  stale issues cleanup, the pull request caches cleanup and the repository
  doctor (daily at 06:00 UTC), the caches cleanup (day 1 of each month) with
  the caches warmup that follows it, and the runs cleanup (day 2) finish
  green. Proven by their first runs on schedule; a red one is fixed in its
  workflow. Read the logs of the other workflows before day 2: the runs
  cleanup deletes the runs of every workflow older than 7 days, as it keeps
  no minimum.
- [ ] **File an issue**: find a replacement for CodeClimate, which the
  template no longer uses, to report the quality of the code, also at the
  level of a skill in octomation/maintainer, so that every repository made
  from a template gets it the same way.
- [ ] **On the first Nextra release after 4.6.1** (shuding/nextra#4990): move
  the `nextra-theme-docs` override in `docs/package.json` to zod 4.6.6 or
  later, or drop it, and drop the katex and minimatch overrides its own
  ranges cover. Proven when `npm audit` in `docs/` is clean and the site
  builds.

Overrides in `docs/package.json`:

| Package | Override | Why |
| --- | --- | --- |
| katex | `^0.18.2` | advisories below 0.18.2; Nextra and mermaid ask for 0.16 |
| minimatch | `^11.0.1` | advisories below 11.0.1; Nextra → ts-morph asks for 10 |
| zod | `4.1.12` under `nextra-theme-docs` | **kept vulnerable on purpose**: newer zod breaks Nextra 4.6.1 (shuding/nextra#5036). It validates the repository's own config at build time only; the alert (GHSA-mrhx-c7xc-m3w5) is dismissed as a tolerable risk |
| @xmldom/xmldom | `^0.9.12` under `speech-rule-engine@4.1.4` | advisories of the version speech-rule-engine asks for |

## Integrations to bring back

The update removed integrations that no longer worked. Each item says what
went and what brings it back, or drops what is left of it.

- [ ] **File an issue: egg**. https://egg.octolab.org/, the site of the egg
  tool, does not open, and the README and the docs no longer link it.
  `go-deps-check`, `go-deps-update` and `go-tools-check` of the Makefile
  still call `egg` when it is on `PATH` and skip it silently when it is
  not. Decide: bring egg back on top of the `tool` directive of
  `tools/go.mod` and link its site again, or drop the calls from the
  Makefile.
- [ ] **File an issue**: install gh and gum for the tasks of
  `bin/lib/tools/github.bash` again. `run tools install` fetched them from
  install.octolab.org/vendor, which answers 404, so the task and `@install`
  are gone and the tasks that call `gh workflow` and `gum choose` need both
  installed by hand. Bring them back from a source that serves them, such as
  the releases of cli/cli and charmbracelet/gum, or drop the tasks that need
  them. Proven when `run tools install` on a clean machine puts both into
  `bin/` and the tasks run.

## Checks by occasion

Not open work: what to check each time the occasion comes.

### After Dependabot fails or a security alert opens

A security update of a transitive dependency of `docs/` fails with
`security_update_not_possible` when its parent pins an older range.

- [ ] **Lift it with `overrides`** in `docs/package.json`, then `npm install`
  and `npm audit` in `docs/`, and build the site. Proven when `npm ls <name>`
  shows the patched version and the site builds; add a row to the table of
  overrides above.
- [ ] **When an override cannot be lifted** (the site breaks), dismiss the
  alert as a tolerable risk with the reason and the upstream issue, and say
  so in the table.
