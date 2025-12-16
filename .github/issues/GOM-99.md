---
code: GOM-99
id: I_kwDOC16TM86RDADV
databaseId: 2433482965
number: 262
url: https://github.com/octomation/go-module/issues/262
title: "tools: try golangci-lint fmt in place of goimports"
issueType: Task
labels:
  - "type: improvement"
  - "scope: inventory"
  - "impact: medium"
  - "effort: easy"
  - "scope: deps"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: OPEN
stateReason: null
duplicateOf: null
createdAt: 2024-07-27T13:32:59Z
updatedAt: 2026-12-17T13:57:56Z
lastEditedAt: 2026-12-17T13:57:18Z
closedAt: null
---

# tools: try golangci-lint fmt in place of goimports

## Motivation

The template formats imports with goimports and lints with golangci-lint. golangci-lint v2 formats as well (`golangci-lint fmt`, with goimports among its formatters), so one tool may do both and the list of tools gets shorter. The archived fork kamilsk/go-tools that started this issue is gone: the template uses the official `golang.org/x/tools/cmd/goimports`.

## Scope

`make go-fmt` and the tools of `tools/go.mod` in the three templates.

## Acceptance criteria

- [ ] `golangci-lint fmt` with the local prefix of the module formats the three templates as `goimports -local` does.
- [ ] If it does, goimports leaves `tools/go.mod` and `make go-fmt` runs `golangci-lint fmt`; if it does not, the issue says why and closes.

## Out of scope

- Other formatters, such as gofumpt or gci.

<!-- 2024-07-27T13:33Z https://github.com/octomation/go-module/issues/262#issuecomment-2254151111
is blocked by #191
-->

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/262#issuecomment-7808275138
Rewritten: the fork kamilsk/go-tools is replaced by the official goimports; what is left is whether `golangci-lint fmt` can take its place.
-->
