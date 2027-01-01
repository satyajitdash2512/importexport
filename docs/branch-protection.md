# Protecting main

These settings make GitHub enforce the rules in `CLAUDE.md` for everyone. Only the repository owner can change them, in the browser.

## Branch protection rule

1. Open the repository on GitHub and go to **Settings**, then **Branches**.
2. Under **Branch protection rules**, choose **Add branch protection rule** (or **Add classic branch protection rule** if GitHub offers rulesets first).
3. Set **Branch name pattern** to `main`.
4. Tick **Require a pull request before merging**. Leave **Require approvals** unticked if you are the only reviewer, since GitHub does not let you approve your own pull request.
5. Tick **Require status checks to pass before merging**, then **Require branches to be up to date before merging**.
6. In the search box under it, add these checks. A check only appears after it has run once on any branch.
   - `CI passed`
   - `full stack` (after the full-stack tests pull request has merged)
7. Tick **Require conversation resolution before merging**.
8. Tick **Do not allow bypassing the above settings** so the rules hold for administrators too.
9. Leave **Allow force pushes** and **Allow deletions** unticked.
10. Choose **Create** (or **Save changes**).

## Let the code graph refresh open pull requests

The "Code graph refresh" workflow opens a pull request when main's code graph goes stale after a merge.

1. Go to **Settings**, then **Actions**, then **General**.
2. Under **Workflow permissions**, tick **Allow GitHub Actions to create and approve pull requests**.
3. Choose **Save**.

Without this setting the workflow still pushes the `bot/code-graph-refresh` branch and shows a warning; you can open the pull request from that branch yourself.

## Turn on the local hooks

Each clone runs `npm run hooks:install` once. After that, every `git push` runs the typecheck, the architecture rules, the code graph check and, when MySQL is reachable, the API tests, and it refuses a direct push to `main`.
