# Self-control

Open checks that outlive a working session: things to look at later, decisions
that are waiting, and follow-ups that still need an issue. Each item says when
to look, what proves it and what to do if it fails. An item is removed once it
is proven or moved into an issue.

## Watch

- [ ] **After the Dependabot run on Monday 2026-12-21, then weekly until it
  holds**: the log of the `go_modules in /tools` run lists the modules of the
  `tool` directive among the dependencies it checks. That proves GitHub has
  deployed dependabot/dependabot-core#17256, which lets version updates see
  them; a pull request of the `tools` group follows once a tool has a newer
  release that is at least seven days old. Until then `make go-tools-update`
  updates the tools.
- [ ] **File an issue**: bring the delivery of the documentation to Cloudflare
  Pages back as an alternative to GitHub Pages, with
  `cloudflare/wrangler-action` in place of the removed
  `cloudflare/pages-action`, and support Vercel as a third target. The
  Cloudflare project behind `go-module.pages.dev` is kept for it.
- [ ] **Once a pull request of the `tools` group is raised**: close
  [#546](issues/GOM-105.md) when octomation/go-tool and
  octomation/go-service carry the same `/tools/` entry, as its condition asks.
- [ ] **After the first deploy of these changes**: Documentation delivery
  builds the Nextra 4 site for the custom domain `go-module.octolab.org`,
  without a base path. Proven when https://go-module.octolab.org/ serves the
  site and its links stay on the domain, and when http://go-module.octolab.org/
  and https://octomation.github.io/go-module/ redirect to it.
- [ ] **File an issue**: find a replacement for Codecov, whose upload the
  template no longer runs: a repository made from the template has neither a
  Codecov project nor its token, so the upload did not work there, and the old
  step only left the failure in the log of a job that passed. The replacement
  reports coverage in such a repository without a project or a token of its
  own, also at the level of a skill in octomation/maintainer. The test job
  still keeps the coverage report as an artifact.
- [ ] **On the stable release v1.0.1, tagged by the owner with a signed
  annotated tag, `git tag -s`**: check what the release published, not that
  its jobs are green:
  - the GitHub release is titled by the first heading of
    `docs/content/changelog/v1.0.1.md` and carries the rest of the note as
    its body;
  - proxy.golang.org serves `go.octolab.org/template/module@v1.0.1`, and the
    card of the module on go.octolab.org names that version;
  - no workflow of this repository announces the release in
    octolab/changelog: once the announcement is made, check its record, and
    that the announcement links the GitHub release and the site of the
    project.

  Without the credentials of the Releaser app the job `vanity` of `cd.yml`
  ends green and publishes nothing: look at the records in the showcases.
  vanity-action refuses a tag GitHub does not verify. A refused publish goes
  into an issue with its log; the job reruns alone.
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
