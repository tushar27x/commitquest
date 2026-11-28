# Specs

CommitQuest is built spec-first. Every change that touches behaviour, the API, the schema or the UI starts as a spec in this folder, and no code is written until the developer approves it.

```
docs/specs/
  README.md            this file
  _template/           spec.md, plan.md, tasks.md: copy these
  NNN-short-name/      one folder per change (001, 002, ...)
    spec.md            WHAT and WHY
    plan.md            HOW
    tasks.md           the work, in small steps
```

## The flow

1. **Spec.** `spec.md` says what the change is and why: the problem, the user-visible behaviour, acceptance criteria, what is out of scope, open questions. No file names, no code.
2. **Plan.** `plan.md` says how: the approach, the files and layers touched, the data model and API changes, the risks, how it will be tested. It names the alternatives that were rejected.
3. **Tasks.** `tasks.md` cuts the plan into small tasks, each one commit. A task has a goal, the files it touches, the check that proves it (a command), and a checkbox.
4. **Approval.** The three documents are shown to the developer together. Nothing else happens until they say yes. Changes requested at this point change the documents, not the code.
5. **Implement.** One task at a time, in order. Tests first for pure logic. After each task: run its check, tick its box, commit.
6. **PR.** One PR per spec, from a branch named after the folder. The PR description links the three documents and lists the acceptance criteria with their evidence.

If the work reveals that the spec or plan is wrong, stop, fix the document, get it re-approved (a one-line note is enough for a small correction), then continue.

## What needs a spec

| Change | Needs |
|---|---|
| New feature, endpoint, screen, migration, scheduled job, config or infra change | Full spec, plan and tasks |
| Behaviour change to something that exists | Full spec, plan and tasks (the spec states old and new behaviour) |
| Bug with a non-obvious cause or a design decision in the fix | A short spec (problem, expected, acceptance), a plan of a few lines, tasks |
| Typo, copy edit, dependency bump, a one-line obvious fix, docs only | No spec. Say so in the PR description |

When unsure, write the spec. A short one costs five minutes.

## Numbering and branches

- Folders are numbered in creation order: `001-…`, `002-…`. Take the next number after the highest in this folder.
- The branch is `spec/NNN-short-name`, cut from fresh `main`. The spec, plan and tasks are the first commit on it, so the PR shows them next to the code.
- Status lives in the header of `spec.md`: `Draft` → `Approved` → `Implemented` (or `Dropped`). The PR that implements a spec sets `Implemented`.

## Rules that apply to every spec

- Follow the conventions in [`AGENTS.md`](../../AGENTS.md): DTOs only from controllers, no secrets or tokens in logs, no token-shaped literals in tests, the archetype is scored by code and never by the LLM, every AI output has a static fallback, Flyway is the only schema writer and applied migrations are never edited.
- **Contract first.** A spec that changes an HTTP response updates `docs/api/contract.md`, `docs/api/fixtures/`, `web/lib/api/types.ts` and `web/public/fixtures/` in the same PR. List the exact contract diff in the plan.
- **Database safety.** Tests never touch Neon: `./mvnw test` is offline and `./mvnw verify` uses Testcontainers (Docker needed). `spring-boot:run` uses the live Neon DB: only with the developer's OK, and a task that needs it says so.
- **Bugs.** A bug found on the way gets the next `B` number in `BUGS.md` and is named in the PR.
- **No AI attribution** in commits or PR descriptions: no `Co-Authored-By`, no "Generated with" footer.
- **Keep the index true.** If the change alters the HTTP surface, the package layout or the infra facts, the last task updates the project index in `AGENTS.md`.

## Checks before a PR

Run what the change touches, and write the commands and results in the PR:

- Backend: `./mvnw verify`
- Web: `cd web && npm run lint && npm test && npm run build`
- Wiring or proxy changes: `node e2e/wiring/proxy-check.mjs`
- UI changes: the e2e suites in `e2e/` (local only, not in CI), plus screenshots at 375 and 1280 px
