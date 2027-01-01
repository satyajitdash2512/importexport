# Working in this repository

- Read `docs/code-graph/CONTEXT.md` first: it maps every module of the API and the web app, how they depend on each other and where the large or heavily used files are. Per-file detail is in `docs/code-graph/graph.json`.
- `README.md` describes the product and how to run it; `apps/api/db/README.md` describes the databases.
- To ship a change, run `/ship-pr` (`.claude/commands/ship-pr.md`). It applies every rule below in order.
- Turn on the versioned git hooks once per clone with `npm run hooks:install`.

## Rules for every change

These are the owner's standing rules. They hold for every change, however small, and no brief needs to repeat them.

1. **Branch and pull request.** Start a feature branch from the latest `origin/main`, make checkpoint commits, push the branch and open a pull request. Never push to `main`; the pre-push hook refuses it.
2. **One change, based on main.** Base every pull request on `main`, never on another feature branch. When changes depend on each other, open the next pull request only after the previous one has merged.
3. **Clean code.** Production-style code without comments.
4. **Code graph in the same pull request.** Every change to `apps/api/src` or `apps/web/src` updates `docs/code-graph`: run `npm run graph`, give any new folder a module in `docs/code-graph/curation.json` and correct a module's purpose when the change alters it, then make sure `npm run graph:check` passes (see `docs/code-graph/README.md`). A change that touches no source says so in the pull request instead.
5. **Design review before the pull request.** Review every change against SOLID and general design principles: single responsibility, clear module boundaries, dependencies pointing the right way, no duplication and no leaky abstractions. Fix what the review finds and list the findings in the pull request under "Design review".
6. **Architecture rules stay green.** `npm run arch` checks the module boundaries, import cycles and file length in `tools/architecture/rules.json`. Known violations are listed there with a reason; a fix removes or lowers its entry in the same pull request, and new code never adds one without approval.
7. **Mergeable before review.** Before saying a pull request is ready for review, check on GitHub that it merges cleanly into the latest `main` (`mergeable_state` is `clean`). If it conflicts, merge `main` into the branch, resolve the conflicts (regenerate the code graph rather than hand-merging its generated files), run the checks, push, and wait for CI to pass again.
8. **CI green before review.** A pull request is ready for review only when every CI check on its latest commit has passed.
9. **Merging is the owner's.** Never merge a pull request, approve one, or change repository settings.

## Checks

| Command | What it runs | Where it runs |
| --- | --- | --- |
| `npm run typecheck` | `tsc` for the API and the web app | pre-push hook, CI |
| `npm run build` | API compile and Vite production build | CI |
| `npm run arch` | Architecture rules | pre-push hook, CI |
| `npm run graph:check` | Code graph matches the code | pre-push hook, CI |
| `npm test` | API integration tests; needs MySQL migrated and seeded (`npm --workspace @hb/api run db:reset`) | pre-push hook when MySQL answers, CI full-stack job |

There is no linter configured; `typecheck` is the static check.
