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
- [ ] **A week after the push of the Dependabot configuration**: the pull
  requests Dependabot opened before it are closed or replaced by the groups
  `actions`, `modules`, `docs` and `tools`. What is still open and no longer
  matches the configuration is closed by hand.
- [ ] **File an issue**: bring the delivery of the documentation to Cloudflare
  Pages back as an alternative to GitHub Pages, with
  `cloudflare/wrangler-action` in place of the removed
  `cloudflare/pages-action`, and support Vercel as a third target. The
  Cloudflare project behind `go-module.pages.dev` is kept for it.
- [ ] **Once a pull request of the `tools` group is raised**: close
  [#546](issues/issue-546.md) when octomation/go-tool and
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
