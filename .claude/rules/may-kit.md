# Branches of this repo

- **Two branches only:** `main` is production, `dev` is the working branch. **No feature branches.**
- **Work happens on `dev`** (worktree `may-kit-ohne-klick`). The clone `may-kit` stays on `main`: the mods run live from it, and the panel's auto-update only fast-forwards `main`.
- **Release** is a pull request `dev` → `main`, only on the person's word. Nothing is pushed to `main` directly.
- `main` is protected by a GitHub ruleset (pull request only, no force push, no deletion); never bypass or change it without the person's word.
