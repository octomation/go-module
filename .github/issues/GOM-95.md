---
code: GOM-95
id: I_kwDOC16TM851eCOr
databaseId: 1970807723
number: 176
url: https://github.com/octomation/go-module/issues/176
title: "docs: the README starts the work, the index of the site presents the project"
issueType: Task
labels:
  - "type: improvement"
  - "scope: docs"
  - "impact: medium"
  - "effort: medium"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: CLOSED
stateReason: COMPLETED
duplicateOf: null
createdAt: 2023-10-31T16:07:10Z
updatedAt: 2026-12-19T06:48:07Z
lastEditedAt: 2026-12-19T06:47:52Z
closedAt: 2026-12-19T06:48:07Z
---

# docs: the README starts the work, the index of the site presents the project

## Motivation

`README.md` and `docs/content/index.mdx` are the same file today, and every change is made twice. That is a misunderstanding: they serve different readers. The README is the technical document on GitHub for someone who starts working with the project; the index of the site presents the project to people who do not know it yet, and the project is getting a new site.

## Scope

- What the README says and what the index of the site says.
- What both must keep alike: the name and the short description the hubs read.

## Acceptance criteria

- [x] `README.md` is a technical start: what the project is, how to start, build, check and release it.
- [x] `docs/content/index.mdx` presents the project: what it gives and why to choose it.
- [x] The two no longer copy each other, and the name and the description stay alike.
- [x] octomation/go-tool and octomation/go-service follow the same split.

## Out of scope

- The new site itself.

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/176#issuecomment-7808270797
Rewritten: the README and the index of the site should not be equal; the README is the technical start on GitHub, the index presents the project on its site.
-->
