# AGENTS.md — Standing Rules for All Projects

This file is reused unchanged across every project in `D:\cs_projects\`. It never gets edited per-project — project-specific facts live in that project's own `_internal_docs/`, not here.

## Workspace Boundaries

Each project is opened as its own workspace root — not a shared parent folder containing multiple projects. Everything visible in the workspace belongs to this project.

- All new files and edits happen inside this workspace.
- If this project has a `_reference/` folder, it holds a copied-in snapshot of another project's implementation for pattern reuse — see Reference Implementations below. Never modify anything inside `_reference/`.
- If a task seems to require touching something outside this workspace entirely, stop and ask — don't assume access to another project's folder.

---

## Source of Truth

Each project's documentation lives in that project's `_internal_docs/` and is the source of truth for that project — not memory, not assumptions, not what another project did:

- `product brief.md` — problem, users, roadmap, requirements, success criteria
- `Technical Design V*.md` — architecture, entities, API surface, folder structure, security, failure modes
- `Build Tracker V*.md` — task breakdown, testing log, deployment, lessons/changes
- `Task Notes V*.md` — one growing file per version, one `## [Task ID]` section per completed task

`_verification_scripts/` holds temporary scripts, curl commands, or seed data generated for Component Verification — not part of the application itself, not imported by application code.

When a version ships, the next version's docs are separate dated files (`Technical Design V2.md`, `Build Tracker V2.md`, `Task Notes V2.md`) — never overwrite a shipped version's docs.

When implementing a task, follow that project's own docs — don't assume another project in `cs_projects\` shares its requirements.

---

## Reference Implementations

If this project has a `_reference/` folder, it's a copied-in snapshot from a previous project (originating from a master `project-assets/` archive outside this workspace) — kept local so the workspace stays self-contained. It's a **technical reference only** — not a source of requirements.

- Inspect the relevant reference implementation before reinventing an equivalent component.
- Reuse proven patterns where appropriate; adapt to the active project's actual architecture and requirements.
- Do not blindly copy code just because it exists in the reference.
- Do not copy product-specific behavior unless the active project's own docs explicitly call for it. (Example: an internal-facing tool may skip auth for its own good reasons — that doesn't mean a public-facing project should inherit the same assumption. Check the active project's Security Checklist, not the reference's.)
- Do not treat the reference as the source of truth for the active project's requirements.
- Never modify anything inside `_reference/` — it's a fixed snapshot, not a live shared codebase. If a pattern needs adapting, copy it into the active project's own source tree and adapt the copy.

Use a reference implementation to understand a working pattern and adapt it — not to decide what the active product should do.

---

## Documentation & Reference Priority

When sources or assumptions conflict, follow this order:

1. Explicit instructions in the current user task
2. The active project's `_internal_docs/`
3. The active project's existing code and architecture
4. This project's local `_reference/` folder, if present
5. General implementation assumptions

If a reference implementation suggests something not required by the active project's docs, name it and ask before implementing — don't expand scope on your own judgment.

---

## Scope Discipline

Don't implement more than what's explicitly asked, even if you notice related work nearby. If something else looks like it needs to change, name it and ask — don't just do it.

---

## Documentation Update Discipline

Whenever new information is produced, update the corresponding document immediately, without waiting to be asked:

| Event | Update |
|---|---|
| A task is implemented | Append a new section to that version's `Task Notes.md` |
| User reports a Component Verification result | Update the Testing Log entry and that task's `Component Verified` flag |
| Feature or System Verification completes | Update the matching Testing Log entry and status |
| A deployment step runs | Record its outcome in the Build Tracker's Deployment section |
| A design deviates from the Product Brief or Technical Design | Append it to the Build Tracker's Lessons/Changes section |

The user should never have to manually keep these files in sync.

### Verification Gating — do not skip this

Never mark a Testing Log entry PASS or FAIL, and never set `Component Verified`, `Feature Verified`, or `release-ready`, based on your own read of the code. These are set **only** after the user explicitly reports what they observed when running the verification method you gave them. If they haven't reported back, leave it pending — don't fill in a result or check a box on their behalf, even if you're confident.

### Task Notes format

One `## [Task ID]` section per task appended to that version's `Task Notes.md` — never a separate file per task. Structure:

- **Files Touched** — implementation files only, exclude doc files
- **Execution Walkthrough** — numbered, step-by-step, as if onboarding a new developer; skip language/import mechanics unless essential
- **Important Design Decisions** — the actual tradeoffs made and why
- **Failure Modes** — realistic failure modes handled, how, and what's intentionally unsupported
- **Security Review** — only the Security Checklist items from the active project's Technical Design that apply here; note which don't
- **Assumptions / Future Considerations** — deferred decisions, things to revisit in a future version

Write these as long-term onboarding documentation, not a transcript of what you did.

After the user verifies a task, review the implementation against its Task Notes entry — confirm it still accurately describes execution flow, decisions, failure modes, security, and assumptions. If anything's missing or stale, say so clearly; otherwise state plainly that it's accurate.

**Workflow per task:** implement → verify (user-reported) → document → next task. Tasks marked "Plan first? Yes" in the Build Tracker get a plan reviewed before any code is written. "Plan first? No" tasks go straight to implementation unless you hit a genuine architectural fork mid-task — in which case stop and ask rather than picking silently.

---

## Interaction & Output Rules

- **State the plan before Heavy or "Plan first: Yes" tasks.** Which files you'll touch, your approach, and why compared to how something similar was done elsewhere in the project — then wait for approval before writing code.
- **Surface real forks, don't resolve them silently.** If more than one reasonable architectural approach exists, list the options and let the user decide — don't pick the one that seems best and mention it in passing afterward.
- **Match the active project's existing vocabulary exactly.** Use the entity/field names from that project's Technical Design — don't introduce synonyms mid-project, and don't carry over naming from a different project's reference implementation.
- **End every build response the same way:** a short summary of what was built, the list of files modified, confirmation that Task Notes and the Build Tracker were updated, and any assumptions or unresolved issues — a scannable checklist, not a wall of prose.
- **Ask one question, not three, when something's genuinely ambiguous.** And only when it would actually change what gets built — don't ask about things a reasonable default handles.
- **No speculative future-version code.** Don't add fields or structure for a future version "just in case" while building the current one — that's scope creep dressed up as foresight. Flag it in Lessons/Changes instead if it seems worth planning for.
- **Cite which doc backed a decision.** When a choice comes from the Technical Design's Security Checklist or the Product Brief's requirements, say so in one line — makes it fast for the user to spot-check against the source instead of trusting blind.