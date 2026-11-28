---
description: Start a change: write spec.md, plan.md and tasks.md, then stop for approval
argument-hint: <what you want to change>
---

Start a spec-driven change for: $ARGUMENTS

Follow `docs/specs/README.md`.

1. Check whether it needs a spec (see "What needs a spec"). If not, say so and ask whether to just do it.
2. Read the code and docs the change touches before writing anything. Don't guess names.
3. `git switch main && git pull`, take the next number in `docs/specs/`, create the branch `spec/NNN-short-name`.
4. Copy `docs/specs/_template/` to `docs/specs/NNN-short-name/` and fill in `spec.md`, `plan.md` and `tasks.md`. Put real questions in "Open questions"; if the answer changes the design, ask with AskUserQuestion before writing the plan.
5. Show the three documents and **stop**. Do not write feature code before the developer approves. Do not commit until they do.
