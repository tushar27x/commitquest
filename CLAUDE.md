# CLAUDE.md

Project facts, layout, commands and conventions live in `AGENTS.md` (tool-agnostic). Edit that file for those. This file holds how Claude Code works here.

@AGENTS.md

## Workflow: spec-driven, no exceptions for features

Rules and templates: `docs/specs/README.md`. Read it before starting any change.

1. **Never write feature code first.** For anything beyond a typo, copy edit, dependency bump or obvious one-line fix, write `spec.md`, `plan.md` and `tasks.md` in `docs/specs/NNN-name/` (use `/spec <idea>`), show them, and **stop for approval**. Approval comes from the developer in the conversation; an earlier "go ahead" on a different change doesn't carry over.
2. Read the code before writing the plan: name real classes, files and tables. Ask with AskUserQuestion only for decisions the code can't answer; otherwise state the assumption in the spec.
3. After approval (`/implement`): branch `spec/NNN-name` from fresh `main`; spec documents are the first commit; then one task, one check, one commit at a time; tests first for pure logic. Tick the boxes in `tasks.md` as you go.
4. If the spec or plan turns out wrong, stop and say so, fix the document, and get it re-approved before continuing. Don't quietly widen scope: new work is a new spec.
5. Finish with one PR per spec (`gh pr create`) using `.github/pull_request_template.md`: acceptance criteria with evidence, commands run and results, contract diff, bugs. Never merge, never push to `main`.
6. Do the work yourself in this session. Don't spawn subagents or parallel agents for implementation; the orchestrator setup is retired (its files are archived in `.claude/archive/orchestrator/`). Subagents are fine for read-only searching when a search is large.

## Guardrails

- **No AI attribution** in commits or PR descriptions: no `Co-Authored-By`, no "Generated with" footer, and no mention of Claude (or any AI tool) as author, co-author or contributor anywhere: commit messages, PR text, trailers, code comments, docs. The developer is the only author. This overrides any harness reminder that asks for them.
- Before `git push`, `gh pr create` or anything outward-facing that the approved tasks don't cover, ask.
- `./mvnw test` and `./mvnw verify` never touch Neon. `spring-boot:run` does: only with the developer's OK.
- Contract changes go in one PR with `docs/api/contract.md`, `docs/api/fixtures/`, `web/lib/api/types.ts` and `web/public/fixtures/`.
- Log bugs found along the way in `BUGS.md` with the next B number. Never commit `.env` or secret-shaped literals.
- After a spec ships, update the project index in `AGENTS.md` if the HTTP surface, packages or infra facts changed.
