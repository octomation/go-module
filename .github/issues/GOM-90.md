---
code: GOM-90
id: I_kwDOC16TM85tCMBB
databaseId: 1829290049
number: 145
url: https://github.com/octomation/go-module/issues/145
title: "docs: start a project from the command line with gonew or egg new"
issueType: Feature
labels:
  - "type: feature"
  - "scope: docs"
  - "impact: medium"
  - "effort: easy"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: OPEN
stateReason: null
duplicateOf: null
createdAt: 2023-07-31T14:15:52Z
updatedAt: 2026-12-17T13:57:39Z
lastEditedAt: 2026-12-17T13:57:12Z
closedAt: null
---

# docs: start a project from the command line with gonew or egg new

## Motivation

A project starts from the template with "Use this template" on GitHub, while a Go developer may want to start it from the command line. `gonew` (golang.org/x/tools/cmd/gonew) creates a module from a template module, and the experiment with it worked (https://gist.github.com/kamilsk/159eef5114f4e67b8a45cbcf76f80798, golang/go#61669). But `gonew` takes the zip of the module from the proxy, and a folder with its own `go.mod`, such as `tools/`, is not in that zip, so the new project loses its tools. `egg new` could start a project from the whole repository, the tools and the integrations included.

## PoC

```bash
$ gonew go.octolab.org/template/module@latest example.com/me/project
$ egg new go.octolab.org/template/module example.com/me/project
```

## Acceptance criteria

- [ ] The README says how to start a project with `gonew` and what it leaves out.
- [ ] `egg new` starts a project from the template with `tools/` and the workflows, or the issue says why not and closes.
- [ ] A project started from the command line passes `make tools lint test`.

## Out of scope

- The start on GitHub with the skills: [[GOM-107]].
- Starts of octomation/go-tool and octomation/go-service: octomation/maintainer#153.

<!-- 2023-08-01T10:22Z https://github.com/octomation/go-module/issues/145#issuecomment-1660022799
Steps:
- add `gonew` into the `tools`
- test it with the module
- send feedback to https://github.com/golang/go/discussions/61669
-->

<!-- 2023-08-09T19:47Z https://github.com/octomation/go-module/issues/145#issuecomment-1672048713
https://gist.github.com/kamilsk/159eef5114f4e67b8a45cbcf76f80798
-->

<!-- 2023-08-09T19:47Z https://github.com/octomation/go-module/issues/145#issuecomment-1672048972
https://github.com/golang/go/discussions/61669#discussioncomment-6683945
-->

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/145#issuecomment-7808267457
Rewritten: the start from the command line with `gonew`, with what it leaves out (`tools/`), and with `egg new` as the start that keeps the whole repository.
-->
