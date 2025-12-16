---
code: GOM-97
id: I_kwDOC16TM8563pWY
databaseId: 2061407640
number: 191
url: https://github.com/octomation/go-module/issues/191
title: "dev: drop unsupported go versions"
issueType: null
labels:
  - "type: improvement"
  - "scope: code"
  - "scope: inventory"
  - "impact: medium"
  - "effort: easy"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: CLOSED
stateReason: COMPLETED
duplicateOf: null
createdAt: 2024-01-01T08:19:52Z
updatedAt: 2026-12-17T13:58:28Z
lastEditedAt: null
closedAt: 2026-12-17T13:58:28Z
---

# dev: drop unsupported go versions

**Motivation:** reduce maintenance cost.

Resources
- https://endoflife.date/go
- https://go.dev/doc/devel/release#policy

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/191#issuecomment-7808272989
Done in 473e00f: the template supports the two latest Go releases. `go.mod` says `go 1.26.0`, CI tests Go 1.26, Go 1.27 and the latest release, and `GO_VERSIONS` of the Makefile is `1.26 1.27`. Released in v1.0.1.
-->
