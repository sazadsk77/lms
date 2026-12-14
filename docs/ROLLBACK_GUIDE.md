# Rollback Guide — LMS v3

> **Important**: Rolling back the frontend static bundle restores previous UI/client code only. It does **NOT** reverse any database mutations already committed by the original PHP backend.

---

## 1. Static Hosting Rollback
1. Retain the previous verified `dist/` release artifact (`release-1.0.0-rc.1` or prior).
2. Re-publish the previous `dist/` directory to the static host and invalidate CDN cache on `index.html`.
3. Retain previous `dist/assets/*` hashed files briefly during rollout so active sessions do not fail on lazy-loaded route chunks.

## 2. Safe Local Git Recovery (Non-Destructive)
- **Never** run `git reset --hard`, `git push --force`, or discard uncommitted local work.
- To inspect or rebuild from a prior verified checkpoint without destroying history:
  ```powershell
  git checkout <verified-commit-hash> --detach
  npm ci
  npm run build
  ```
- To return to `main`: `git checkout main`.
