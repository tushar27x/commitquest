---
description: Implement an approved spec task by task, then open the PR
argument-hint: <spec folder, e.g. 004-private-lock> (optional)
---

Implement the approved spec: $ARGUMENTS (default: the folder of the current `spec/NNN-*` branch).

Follow `docs/specs/README.md`.

1. Confirm `spec.md` is approved. If the developer hasn't approved it in this conversation, stop and ask.
2. Make the first commit the three spec documents (status `Approved`).
3. For each unchecked task in `tasks.md`, in order: do only that task, run its **Check**, tick its box, commit it (one commit per task, message names the task). No AI attribution lines.
4. If the work shows the spec or plan is wrong, stop, update the document, tell the developer, and get it re-approved before going on.
5. Finish with the final task (index, status `Implemented`), run the checks from the README, and open the PR with `gh pr create`: the description links the three documents, lists each acceptance criterion with its evidence, the commands run and their results, bugs found (B-numbers) and contract changes. Don't merge.
