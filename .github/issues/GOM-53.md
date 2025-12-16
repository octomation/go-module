---
code: GOM-53
id: I_kwDOC16TM85QHm1D
databaseId: 1344171331
number: 56
url: https://github.com/octomation/go-module/issues/56
title: "ci/cd: apply the repository settings with octomation/settings-action"
issueType: Task
labels:
  - "type: improvement"
  - "scope: inventory"
  - "impact: medium"
  - "effort: hard"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: OPEN
stateReason: null
duplicateOf: null
createdAt: 2022-08-19T09:12:25Z
updatedAt: 2026-12-17T13:57:32Z
lastEditedAt: 2026-12-17T13:57:06Z
closedAt: null
---

# ci/cd: apply the repository settings with octomation/settings-action

## Motivation

The settings of the repository are meant to live as code in `.github/settings.yml`, but the Probot Settings app that applied the file is gone, so nothing enforces it and the settings are made by hand. The app was hard to observe and to debug anyway. octomation/settings-action takes its place: the repository applies its own settings with a workflow, and a drift is visible.

## Scope

- Apply `.github/settings.yml` with octomation/settings-action (octomation/settings-action#16).
- One source of the settings: what the repository checks about itself comes from the same file.
- The same in octomation/go-tool and octomation/go-service.

## Acceptance criteria

- [ ] A workflow applies `.github/settings.yml` with octomation/settings-action, pinned by commit; a run says what it changed and changes nothing when GitHub matches the file.
- [ ] A difference between the file and GitHub is named by a run, not found by hand.
- [ ] There is one file of settings, and `.github/integrations/README.md` no longer describes the Probot app.
- [ ] octomation/go-tool and octomation/go-service carry the same.

## Out of scope

- The settings of the organization.

<!-- 2022-10-12T09:35Z https://github.com/octomation/go-module/issues/56#issuecomment-1275874596
<img width="931" alt="image" src="https://user-images.githubusercontent.com/1165416/195307257-8d4dfe9e-715d-408c-aa2a-ba82cc6e061b.png">

bad example and extra motivation https://github.com/octomation/go-module/pull/66#issuecomment-1275862595
-->

<!-- 2023-01-11T07:05Z https://github.com/octomation/go-module/issues/56#issuecomment-1378320107
research and try:
- https://github.com/marketplace/actions/github-action-to-run-probot-settings
- https://github.com/repository-settings/app/pull/409
- https://github.com/probot/adapter-github-actions
- https://jasonet.co/posts/probot-app-or-github-action/
- https://github.com/repository-settings
-->

<!-- 2023-01-11T07:11Z https://github.com/octomation/go-module/issues/56#issuecomment-1378323959
related to octomation/settings-action/issues/16
-->

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/56#issuecomment-7808264093
Rewritten: the Probot Settings app is not installed any more, so `.github/settings.yml` is not applied by anything; the plan is octomation/settings-action instead of a bot.
-->
