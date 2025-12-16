---
code: GOM-92
id: I_kwDOC16TM85yezVI
databaseId: 1920677192
number: 165
url: https://github.com/octomation/go-module/issues/165
title: "ci/cd: notification failed"
issueType: null
labels:
  - "type: bug"
  - "severity: major"
  - "scope: inventory"
  - "impact: high"
  - "effort: easy"
assignees:
  - kamilsk
milestone: "[[GOM-M2]]"
parent: null
issueFields: {}
state: CLOSED
stateReason: COMPLETED
duplicateOf: null
createdAt: 2023-10-01T09:59:02Z
updatedAt: 2026-12-17T13:58:18Z
lastEditedAt: null
closedAt: 2026-12-17T13:58:18Z
---

# ci/cd: notification failed

Details are here https://github.com/octomation/go-module/actions/runs/6368619994/job/17288179412.

<!-- 2026-12-17T14:00Z https://github.com/octomation/go-module/issues/165#issuecomment-7808268620
Done: the run linked here is gone (the API answers 404), so its exact log cannot be read again. The notify action of that time ended with `exit 1` on "Cannot define notification message" and put the commit message straight into the shell; 3990526 passes the text through the environment, falls back to "regular healthcheck" and skips the send without a webhook. The recent runs of the notification are green. A new failure goes into a new issue with its log.
-->
