---
code: GOM-88
id: I_kwDOC16TM85oozDu
databaseId: 1755525358
number: 130
url: https://github.com/octomation/go-module/issues/130
title: "ci/cd: a repository made from the template is green after its bootstrap"
issueType: Task
labels:
  - "type: improvement"
  - "scope: docs"
  - "scope: inventory"
  - "impact: medium"
  - "effort: easy"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: "[[GOM-107]]"
issueFields: {}
state: OPEN
stateReason: null
duplicateOf: null
createdAt: 2023-06-13T19:27:28Z
updatedAt: 2026-12-17T13:57:37Z
lastEditedAt: 2026-12-17T13:57:08Z
closedAt: null
---

# ci/cd: a repository made from the template is green after its bootstrap

## Motivation

A repository made from the template starts red: the documentation delivery fails while GitHub Pages is not set up, and every workflow that needs a setting, a secret or a domain of its own fails the same way until a person finds and fixes it. Switching workflows off by a list does not help the project, it only hides what it still lacks. The bootstrap of a new project with the skills of [[GOM-107]] sets up what the workflows need, so that CI/CD is green from the first run after it.

## Scope

- What the workflows of the template need from a new repository: GitHub Pages, its own domain in the settings the doctor checks, the secrets and admissions of the hubs.
- What the bootstrap with the skills sets up, and what a workflow says when it is still missing.

## Acceptance criteria

- [ ] A fresh repository made from the template and bootstrapped with the skills of [[GOM-107]] is green in every workflow.
- [ ] Before the bootstrap, a workflow that lacks a setting stops with a message that names the setting and the step of the bootstrap that sets it, not with the error of an action.
- [ ] The workflows README lists what the bootstrap sets up.

## Out of scope

- A list of workflows to switch off.
- The skills themselves: [[GOM-107]].

<!-- 2023-06-14T10:35Z https://github.com/octomation/go-module/issues/130#issuecomment-1590939364
The alternative is to provide more convenient messages to handle failed builds.
-->

<!-- 2023-06-18T19:43Z https://github.com/octomation/go-module/issues/130#issuecomment-1596247393
https://github.com/actions/configure-pages/blob/f156874f8191504dae5b037505266ed5dda6c382/action.yml#L18-L19

```
Run actions/configure-pages@v3
  with:
    token: ***
    enablement: false
Error: Get Pages site failed. Please verify that the repository has Pages enabled and configured to build using GitHub Actions, or consider exploring the `enablement` parameter for this action.
Error: HttpError: Not Found
```
-->

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/130#issuecomment-7808266355
Rewritten: a repository made from the template gets the skills of #575 to bootstrap the project, which sets up what the workflows need, instead of switching actions off by a list.
-->
