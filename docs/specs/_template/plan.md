# NNN · Plan

## Approach

The design in a few paragraphs: where the change lives and why it fits the existing code. Name the classes, components, tables and endpoints it builds on (read them first, don't guess).

## Changes by area

| Area | Change |
|---|---|
| Schema (`db/migration/`) | New `V__` file, or none |
| Backend (`src/main/`) | |
| API contract (`docs/api/`, `web/lib/api/types.ts`, fixtures) | The exact diff, or none |
| Web (`web/`) | |
| Config / infra / CI | |
| Docs (`AGENTS.md` index, `docs/`) | |

## Alternatives considered

| Option | Why not |
|---|---|
| | |

## Risks

Data loss, migrations on the live DB, rate limits, cost (LLM calls), privacy, backwards compatibility, rollback.

## Test strategy

Which test covers which acceptance criterion: unit, `*IT` (Testcontainers), contract, web, e2e, manual with screenshots.

| AC | Test |
|---|---|
| AC1 | |
