---
code: GOM-79
id: I_kwDOC16TM85hKo6x
databaseId: 1630178993
number: 98
url: https://github.com/octomation/go-module/issues/98
title: "dev: add git flow targets"
issueType: null
labels:
  - "type: feature"
  - "scope: inventory"
  - "impact: high"
  - "effort: medium"
  - "status: pending"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: CLOSED
stateReason: COMPLETED
duplicateOf: null
createdAt: 2023-03-18T05:34:46Z
updatedAt: 2026-12-17T13:58:15Z
lastEditedAt: null
closedAt: 2026-12-17T13:58:15Z
---

# dev: add git flow targets

**Motivation:** port best practices from my dotfiles.

**Interface**

```bash
$ run git pull
# git stash
# git fetch
# git pull --rebase
# run something to update env, e.g. make tools if checksum has changed
```

<!-- 2023-06-02T09:41Z https://github.com/octomation/go-module/issues/98#issuecomment-1573449523
blocked by #125
-->

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/98#issuecomment-7808265220
Done: `run refresh` does what the issue asks. `bin/lib/git/core.bash` (`@pull`) fetches, stashes a dirty tree, pulls with `--rebase` and restores the stash; `bin/lib/core/refresh.bash` then installs the documentation dependencies and runs `make deps tools`. The README documents it. The tools are refreshed every time rather than only when a checksum changes; that was an example, not a criterion.
-->
