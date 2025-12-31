---
code: GOM-98
id: I_kwDOC16TM86ItCyk
databaseId: 2293509284
number: 247
url: https://github.com/octomation/go-module/issues/247
title: "ci/cd: add renovate as alternative to dependabot"
issueType: null
labels:
  - "type: feature"
  - "scope: inventory"
  - "impact: low"
  - "effort: medium"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: OPEN
stateReason: REOPENED
duplicateOf: null
createdAt: 2024-05-13T18:18:35Z
updatedAt: 2026-12-25T11:34:47Z
lastEditedAt: 2024-05-13T18:18:50Z
closedAt: null
---

# ci/cd: add renovate as alternative to dependabot

**Motivation:** https://github.com/dependabot/dependabot-core/issues/2201 and [[GOM-64]].

See https://www.mend.io/renovate-community/.

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/247#issuecomment-7808274020
Not planned: both reasons are gone. Dependabot runs weekly on Monday with a cooldown of seven days and grouped updates (#395), and the one later reason, the `tool` directive, is supported by Dependabot itself (#546). A need to run updates on demand would be a new issue with that criterion.
-->

<!-- 2026-12-25T11:34Z https://github.com/octomation/go-module/issues/247#issuecomment-8064823465
Reopening for a workflow dependency that is separate from the Go `tool` directive covered by #546.

During the indexit v0.4.3 preparation, GoReleaser was updated from v2.18.2 to v2.20.5 across CI, continuous delivery, and cache warmup. Dependabot can update the action reference in `uses: goreleaser/goreleaser-action@<sha>`, but its GitHub Actions updater does not track the separate GoReleaser binary version passed via `with.version`. When the binary is installed by the action, the Go module updater does not cover it either.

[Renovate supports this exact action input](https://docs.renovatebot.com/modules/manager/github-actions/#updating-with-values-in-github-actions). Evaluate a focused setup for the Go template family. A proof of concept should propose one PR updating all GoReleaser binary pins used by CI, delivery, and cache warmup, with the existing pin checks passing. Keep this evaluation separate from changing the updater for dependencies already covered by Dependabot.
-->
