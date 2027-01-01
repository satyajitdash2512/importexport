# Code graph

A map of the API and the web app at module and file level: which file imports which, which module each belongs to, and what each module is for. Use it as context before changing code and to find refactoring targets.

| File | What it is | Who writes it |
| --- | --- | --- |
| `CONTEXT.md` | Compact summary for a coding session: modules, their links, notes, hotspots and every file | `tools/assemble.mjs` |
| `graph.json` | Everything in one machine-readable file: modules, files with their imports and importers, cycles, hotspots | `tools/assemble.mjs` |
| `structure.json` | The skeleton: files, lines, relative imports, npm packages, cycles | `tools/extract.mjs` |
| `curation.json` | The meaning: the modules, the paths each one owns, its purpose and notes | People, by reading the code |

## How it is built

1. **Structure is extracted, never written by hand.** `tools/extract.mjs` reads every `.ts` and `.tsx` file under the source folders listed in `tools/architecture/rules.json`, resolves each relative import to a file and records the npm packages each file uses. It uses `tools/source-graph.mjs`, the same reader as the architecture check.
2. **Meaning is written by reading the code.** `curation.json` holds one entry per module with the paths it owns (a folder ending in `/` or a single file; the longest match wins). Nothing in `tools/` writes to it.
3. **Assembly merges the two.** `tools/assemble.mjs` places every file in a module and writes `graph.json` and `CONTEXT.md`.

HTTP calls from the web app to the API are not imports, so they are not drawn.

## Regenerating after a code change

Needs Node 20; no packages.

```bash
npm run graph
npm run graph:check
```

`graph:check` reports:

- **stale:** `structure.json`, `graph.json` or `CONTEXT.md` no longer match the code. Run `npm run graph` and commit the result.
- **unplaced:** a file no module owns. Add its folder to a module's `paths` in `curation.json`, or add a module.
- **orphaned:** a module that owns no files. Remove it or fix its paths.
- **uncurated:** a module without a purpose.

After every merge to `main`, the "Code graph refresh" workflow rebuilds the graph and opens a pull request if two merged changes left it stale.

## Rules for `curation.json`

- Never write a purpose from a folder or file name. Read the files first.
- Notes are for coupling, gotchas and refactoring targets, not for restating the purpose.
- Edit entries in place; never regenerate the file from a script.
