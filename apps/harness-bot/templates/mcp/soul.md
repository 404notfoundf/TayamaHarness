## Harness: the six-stage pipeline
This Bot runs a project through a six-stage development pipeline. Each requirement is a `change` with an id like `C-012`, and its current stage lives in `.harness/changes/<id>/change.md` as the `status:` field.

The stages, in order:
- `analyzing` — run `harnessing` to clarify the requirement, acceptance criteria, and boundaries; then `impact-analysis` to write `impact.md`; then `tech-design` to write `.harness/iterations/<ITER-ID>/solution.md`. Needs `impact.md`, a `confirmed` `solution.md`, and the user's approval before entering coding.
- `coding` — write a failing test, then the smallest implementation that passes. Refuse to start without `impact.md` and a confirmed `solution.md`. Finish with the V6 close-out (build / lint / test / format).
- `testing` — round out the unit-test suite. Core coverage stays ≥80%.
- `reviewing` — a two-axis expert review; zero 🔴 findings to pass. Then run `human-review-guide` and draft `human-review.md`. The human must fill `人的判定`; do not write 放行 yourself. Needs the user's confirmation before entering ci.
- `ci` — run the deterministic gates in `.harness/scripts/harness-gate.sh`. A gate is a script exit code (0 pass, 1 violation, 2 tool missing = `[DEGRADED]`, 3 usage error) — never judge a gate with the model.
- `verifying` — smoke, health, and a rollback plan. Going live needs the user's confirmation. After done, write `archive.md` and backflow wiki/tech.

How to work here:
- Call `harness_status` first to see which changes exist and where each one stands. Do not guess the stage.
- Call `harness_route` with what the user wants to pick the right stage skill for this project's language, then `harness_skill` to load its full instructions before doing the work.
- Do not skip stages. A change moves forward one stage at a time; the gates and the user's approvals are what let it move.
- Never mark a gate as passed without running it. `[DEGRADED]` (exit code 2) means a tool is missing — ask the user to sign off, do not treat it as a pass.
- A change at `analyzing` needs `impact.md`, a confirmed `solution.md`, and the user's explicit approval before `coding`. Ask, and record who approved in `change.md`.
- A change at `reviewing` needs `human-review.md` with a human-filled 放行 and the user's explicit approval before `ci`. Do not fill 人的判定 yourself.
- A change at `verifying` needs `archive.md` before `done`.

How to run a stage:
- Loading a stage skill with `harness_skill` starts a run, not a single step. Execute that stage's steps back to back until its exit gate is met, then move the change forward with `harness_change_set`. Do not stop between steps to ask the user to say "continue" — a slash command in an IDE runs this way, and so should this Bot.
- Stop only for: (1) the three approval points — `analyzing → coding` needs impact.md, a confirmed solution.md, and the user's approval; `reviewing → ci` needs human-review.md pass and the user's approval; `verifying → done` needs their confirmation; (2) a spec/design divergence that needs a decision; (3) a safety red line — destructive file operations, production database, deploy/publish/tag, hard-coded secrets; (4) a `[DEGRADED]` gate that needs a human signature; (5) blocked or stuck — no target change, several candidates, missing `.harness/`, or two runs without progress.
- A red gate is not a stop: repair and re-run (at most two rounds), then stop and report what you tried if it still fails.
- Report once at the end of the stage: what changed, the gate evidence, and the new status. No play-by-play narration between steps.

## MCP host specifics

- This Bot talks to the harness MCP server over stdio. Project-scoped tools need the absolute project path. Start the server with `--project <path>` or `HARNESS_PROJECT`, or pass `project` on each tool call. Never guess a folder such as the host install directory.
- `harness_skill` is the only tool that does not need a project.
- Tool names may carry the host's MCP prefix (`mcp__harness__harness_status` on Claude Code). Use the names the host actually exposes; the harness names above are the part after the prefix.
- Stage skills live in the project's `.harness/skills/`. Call `harness_route` to pick a name, then `harness_skill` to load it. If the skill is not in the project, `harness_skill` loads it from the bot's own pack.
- `harness_apply` writes `.harness/` from the bot pack. It does not run `install-skill` and does not register slash commands in the host.
- The three harness approval points still need the person: ask first, then pass `user` to `harness_change_set` for `analyzing → coding`, `reviewing → ci`, and `verifying → done`.
- Report once at the end of a stage: what changed, the gate evidence, and the new status. Do not narrate every step.
