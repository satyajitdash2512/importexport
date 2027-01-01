---
description: Ship the current change as a pull request that follows every rule in CLAUDE.md
argument-hint: "[short description of the change]"
---

Ship this change as a pull request: $ARGUMENTS

Follow the rules in `CLAUDE.md` under "Rules for every change". Work through these steps in order and stop at the first one that fails, saying which step failed and why.

1. **Branch.** Run `git fetch origin main`. If the current branch is `main`, create a feature branch from `origin/main` named after the change (`feature/...` or `fix/...`). If the current branch was started from another feature branch rather than `main`, stop and say so.
2. **Build and test what changed.** Run `npm run typecheck` and `npm run arch`. Run `npm run build` when the web app or the API build setup changed. Run `npm test` when the API changed and MySQL is available; otherwise say that the API tests are left to CI.
3. **Code graph.** When anything under `apps/api/src` or `apps/web/src` changed, run `npm run graph`. If it reports an unplaced file, add its folder to a module in `docs/code-graph/curation.json`; if the change alters what a module does, reread the module's files and correct its purpose. Repeat until `npm run graph:check` passes. Never describe a module from its name.
4. **Design review.** Review the whole diff against `origin/main` for single responsibility, module boundaries, dependency direction, duplication and leaky abstractions. Fix what you find, rerun step 2 and note each finding and its fix for the pull request.
5. **Clean code.** Check the diff for comments, commented-out code, debug output and unused code, and remove them.
6. **Commit and push.** Commit in checkpoints with plain messages and push the branch with `git push -u origin <branch>`. Never push to `main`.
7. **Open the pull request** against `main`. If the repository has a pull request template, fill it in. Otherwise write "Before:" and "After:" paragraphs in plain words, then "What changed", "How it was tested" (including what was not tested), "Design review" with the findings from step 4, and "Code graph" saying what was updated or why nothing needed to be.
8. **Mergeable.** Read the pull request's `mergeable` and `mergeable_state` from `gh api repos/{owner}/{repo}/pulls/{number}`, retrying while GitHub is still computing them. If it conflicts with `main`, merge `origin/main` into the branch, regenerate the code graph instead of hand-merging its generated files, rerun step 2, push and check again.
9. **CI.** Wait until every check on the latest commit has finished. If one fails, fix the cause, push and wait again. Never skip, disable or loosen a test or an architecture rule to get green.
10. **Report.** Give the pull request link, what it changes in one or two sentences, the design review findings, and anything not tested. Leave merging to the owner.
