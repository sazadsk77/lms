# Workflow: Checkpoint & Handover

Execute this workflow before starting a significant task and after completing any recoverable checkpoint:

## Before Starting a Task
1. Update `docs/CURRENT_TASK.md` with task ID, intent, expected files, acceptance criteria, current progress, dependencies, and recovery instructions.
2. Update `docs/PROJECT_STATE.json` (`current_task`, `current_status: "IN_PROGRESS"`, `updated_at`).

## After Reaching a Verified Checkpoint
1. Verify modified files and run applicable checks (lint, typecheck, unit/integration tests, build).
2. Update `docs/PROJECT_STATE.json` (`current_status`, `completed_tasks`, `last_completed_action`, `next_action`, `last_modified_files`, `last_verified_checkpoint`, `last_test_status`, `updated_at`).
3. Append a structured entry to `docs/DEVELOPMENT_LOG.md` (never overwrite previous entries; never log secrets/PII).
4. Update `docs/CURRENT_TASK.md` with verified progress or next sub-step.
5. Update `docs/HANDOVER.md` with exact resume instructions.
6. Create a clean local Git commit with a conventional commit message when safe. Never push to remote without authorization.
