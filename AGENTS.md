# AGENTS.md

`go.octolab.org/template/module` is a template of a Go module. Open checks that
outlive a working session and decisions that are waiting are kept in
[.github/self-control.md](.github/self-control.md).

A project is created from this template on GitHub and is then filled with its
own code and integrations. Read the examples here (the code, the commands, the
sections of the README and of the documentation) as a scaffold that shows what
such a project can do, not as defects to remove: the project made from the
template replaces them with its own.

## Releases

A release is a signed annotated tag `vX.Y.Z` on `main` with its note in
`docs/content/changelog/vX.Y.Z.md`, pushed to `origin`.

<!-- hub:presentation v1 -->
### How the hubs present this project

The OctoLab hubs (Go modules, skills, the Homebrew tap, install scripts) build this project's card from what this repository publishes. Nothing is written by hand in the hubs, so keep these in order.

Once:

- **Repository description** — one line, `<emoji> <what it is>.` Every hub shows it.
- **Website** — the https address of the project's site, if it has one.
- **Topics** — declare the axes with topics of the form `<axis>--<value>`: one `kind--<kind>` (a template repository needs none: the Template flag says it), one `theme--<theme>`, at most one `family--<family>`, optionally one `series--<slug>` within that family, and `status--<status>` when the project is not active. An archived project is declared by the Archived flag. The prefixes `kind--`, `theme--`, `family--`, `series--`, `status--` are reserved. Values are open; the ones in use today are:
  - kinds: `cli`, `app`, `action`, `service`, `library`, `research`, `catalog`, `template`, `site`
  - themes: `agents`, `dev-workflow`, `knowledge`, `productivity`, `go-toolkit`, `platform`
  - families: `octolab`, `tact`, `sparkle`, `hugs`, `lifeos`
  - statuses: `experimental`, `legacy`
- **Project guides** — `.github/hugs.json` may hold `{"guides":{"human":"docs/","agent":"docs/agents/"}}`. Supply either path or both, relative to the HTTPS website. Remove or adapt this file when creating a project from a template. Activate guides or series only once every target showcase accepts them.
- **README** — open it with `# Name` and a paragraph about the project before the first subheading. The hubs take the title from that heading and the description from that paragraph. For them to get both: the heading is a `#` line, not `<h1>` and not an underlined title, and not a generic word (`Tool`, `Service`, `Module`, `Library`, `Template`, `Project`); the paragraph stands outside a quote, is not set wholly in bold or italics, and is at most 400 characters. A quote, badges and a bold line in the header are fine, but none of them becomes the description.
- **`docs/public/thumb.png`** — PNG, 2400×1260 or 1200×630, at most 2 MiB. Use the same file as the site's `og:image`.
- **`docs/public/icon.svg`** — a square mark, at most 64 KiB, no scripts and no external references.

For every release:

- If the project publishes a GitHub release, title it `<tag> — Slogan.` with a slogan of at most 48 characters, the same as the heading of the release note. The hubs show the slogan as "what is new". A project released by a tag alone needs nothing here.
- Before creating the tag, run `command: check` of every hub action this repository uses and fix what it refuses; read its warnings.
- The release publishes to every hub this repository uses in one run: `cd.yml` calls `.github/workflows/cd.hub.yml` after the release is built. The `check` steps run in CI on every pull request and push to `main`.

Between releases the hubs do not follow this repository: a change of the description, website or topics reaches them only when the project publishes again. To update the cards without a new release, run the `Hubs` workflow (`.github/workflows/cd.hub.yml`) by hand; an empty tag means the latest stable release.
<!-- /hub:presentation -->

<!-- hub:vanity v1 -->
### Go module showcase

`octomation/vanity-action` publishes this Go module to the vanity showcase `octolab/vanity` from `.github/workflows/cd.hub.yml`: the step `Link vanity` gives the other channels of the release the module's facts (its path and its packages main), the job `vanity` publishes the stable tag with the facts of the other channels. The showcase serves the import path on its site and shows a card and a page per version.

- Keep `go.mod` at the repository root with a module path under the host of the showcase's site, and tag releases `vX.Y.Z`, annotated and signed; from v2 on the module path ends in `/vN`. A prerelease tag, or a release marked a draft or a prerelease, is skipped. A module outside that host is skipped with a warning.
- Set inputs only when needed, the same in the regions `hub:link:vanity`, `hub:publish:vanity` and `hub:check:vanity`: `name` (the module's name in the showcase when it is not the repository name: kebab-case segments joined by `/`, such as `ecosystem/tablo`) and `packages` (`all`, `root`, or `auto`: all in a public repository, the root only otherwise).
- A command lives in the module root or in `cmd/<name>`: the card lists those packages named `main`, and every package of the module, as the entry does. The site of the showcase makes the page and the commands from them.
- Before every tag, run `check` with that tag: `gh api repos/octomation/go-module | npx --yes github:octomation/vanity-action#d4f69ef39b6f3463c762a035594d705ad144cdd1 check --repository-file - --tag vX.Y.Z --packages all # v0.5.0`. `check` makes zero network calls from local JSON inputs (`event-file` or `repository-file`); CI runs it on every pull request and push to `main` with `event-file: ${{ github.event_path }}` and the next local patch; that run is in addition, not instead.
- To update the card without a release, run the `Hubs` workflow by hand: the same tag is published again, the card and its version file follow what GitHub tells now. An older tag adds or fixes the file of that version only.
- When `publish` is refused because the showcase does not admit this repository, its message carries the command for an owner of the showcase's organization (`PUB_VANITY`, one key per repository, whatever modules it publishes). Once it has run, rerun the failed job. When it is refused because the module name belongs to another repository in the showcase, set the input `name` to another name.
<!-- /hub:vanity -->

<!-- hub:changelog v1 -->
### Changelog

Each stable release announces itself in the changelogs `octolab/changelog` and `octopot/kamil.samigullin.info` with `octomation/changelog-action`: the job `changelog` of `.github/workflows/cd.hub.yml`, the workflow of the hubs that the release workflow calls after the release is published, writes one announcement of the tag in each with the links of the other channels of the release as its neighbours, and the step `Link changelog` of `.github/workflows/cd.hub.yml` gives the other hubs the facts of the announcement in `octolab/changelog`, the changelog they link to (`.hub-links/changelog.json`). The showcase builds its feed and its pages from the announcements.

- The job `changelog` announces in every row of its list, `strategy.matrix.include`: add a row `- { owner: <owner>, repo: <name> }` to announce in one more changelog, delete its row to stop. Keep `octolab/changelog` in the list: the other hubs link to the announcement there. To stop announcing in a changelog, delete its row, and point `hub:link:changelog`, `hub:check:changelog` and the preview command below at another changelog first when it is the one the other hubs link to. Until octomation/changelog-action#11 is released, connect of the changelog skill refuses this project and changes nothing, so the rows are kept by hand. Each row is a job of its own, `hub / Changelog (<owner>/<repo>)` in the run of the release and `Changelog (<owner>/<repo>)` in a run of `Hubs` by hand: a rerun of the failed jobs runs only the changelogs that failed again, and `gh run rerun --job <job-id>` one of them, its `databaseId` in `gh run view <run-id> --json jobs`. The job runs only when the job `links` succeeds, because an announcement is written once; a link step that fails leaves its link out, and the announcement then goes out without that neighbour for good.
- Write the note of every release at `docs/content/changelog/vX.Y.Z.md`, or where the input `note` points: its first heading is `# vX.Y.Z — Slogan.`, the slogan at most 48 characters and the same as the title of the GitHub release. Front matter is optional: a `title` equal to the heading and a one-line `description` of at most 400 characters.
- The picture is `docs/public/thumb.png` of the common block: without it, or with one that fails, the announcement goes out without a picture.
- Set inputs only when needed, the same in the job `changelog` and the regions `hub:link:changelog` and `hub:check:changelog`: `notes-url` (the page of the note on the project's site, `{tag}` for the tag), `project` (the name in the changelog when it is not the repository name) and `note`.
- Before every tag, write its note and run `gh api repos/octomation/go-module | npx --yes github:octomation/changelog-action#76d4071177d0a99efe8cc3e584a1cac0d59d0aa5 preview --tag vX.Y.Z --repository-file - --notes-url 'https://go-module.octolab.org/changelog/{tag}/' # v0.6.0`; fix what it refuses and read its warnings. `preview` and the job `hub-check` of CI run locally with zero network calls from explicit JSON inputs (`--repository-file` / `event-file`) and read no changelog repository.
- Release from an annotated tag `vX.Y.Z` signed with a key GitHub verifies: the announcement refuses a lightweight or unverified tag, and an immutable release made from one keeps it.
- An announcement is written once: a rerun of the same release leaves it as it is; it writes a commit only to claim the name in the changelog's `ownership.yml` when the name has no line there yet, or to rewrite its own line's `owner/repo` label after a rename or transfer. When the announcement fails after the release is out, rerun the failed jobs of the run: `gh run rerun <run-id> --failed`. A run of the workflow `Hubs` by hand for a released tag whose note is in the tagged commit announces it too, where it has no announcement yet.
- When the announcement is refused because the changelog does not admit this repository, its message carries the command for an owner of the changelog's organization (`PUB_CHANGELOG`, one key per repository, whatever projects it announces). Once it has run, rerun the failed job. When it is refused because the name is held by another repository in the changelog's `ownership.yml`, set the input `project` to another name, or ask a maintainer of the changelog to move the line.
<!-- /hub:changelog -->
