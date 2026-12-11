# slopdash

[![checks](https://img.shields.io/github/actions/workflow/status/r0charm/slopdash/test.yml?branch=main&label=checks)](https://github.com/r0charm/slopdash/actions/workflows/test.yml) [![npm](https://img.shields.io/npm/v/@rocharm/slopdash)](https://www.npmjs.com/package/@rocharm/slopdash) [![node](https://img.shields.io/badge/node-%E2%89%A522.13-339933)](package.json) [![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Audit any TypeScript repo against strict type-safety and anti-AI-slop rules with one command, without adding config or dependencies to it.

```bash
npx @rocharm/slopdash .
```

![slopdash --agent output](https://raw.githubusercontent.com/r0charm/slopdash/main/docs/demo.svg)

- **Zero setup**: nothing is installed in the audited repo, and nothing is written to it unless you ask for a `--report` file.
- **Two tools**: `tsc` (type errors, every project in a monorepo) and `oxlint` (strict, type-aware rules plus [anti-slop](#oxlint) rules).
- **Raw output**: each tool's own output under a `== tool ==` header, nothing reformatted.
- **Agent mode**: `--agent` prints one line per finding with a fix hint, ready to hand to a coding agent.

## Installation

Requires Node 22.13+, and the audited repo's dependencies installed (type-aware rules read its types).

Run it with `npx` as above, or install it globally:

```bash
npm i -g @rocharm/slopdash
```

From a clone (to edit the rules): see [CONTRIBUTING.md](CONTRIBUTING.md).

## Usage

```
slopdash [path] [--tests] [--agent] [--report <file>] [--only <tool> [tool options]]
```

| Option | Effect |
| --- | --- |
| `path` | Directory to audit. Default `.` |
| `--agent` | Compact, plain output for a harness (hook, script, CI log): one line per finding, with oxlint's fix hint. Anyone can run it |
| `--report <file>` | Also write the findings to `<file>` as a markdown checklist grouped by file, with each finding's source line and fix hint. The terminal output is unchanged |
| `--tests` | Also lint test code (skipped by default) |
| `--only <tool>` | Run one tool (`tsc` or `oxlint`); anything after is passed to it, e.g. `--only oxlint -f json` |
| `-h`, `--help` | Show usage |
| `-V`, `--version` | Show version |

### Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Clean |
| `1` | Findings |
| `2` | Setup error |

The worst code across tools wins, so it works as a CI gate:

```yaml
- run: npm ci
- run: npx @rocharm/slopdash .
```

### Auto-fixes

slopdash never edits your repo. oxlint can, if you pass its flags through `--only`:

```bash
slopdash . --only oxlint --fix-suggestions
```

Use it on a clean branch and read the diff. The strict rules here rarely have a safe fix, and the suggestions change behavior: a placeholder `throw` in an incomplete `switch`, `void` on a floating promise, `||` turned into `??`. `--fix` alone applies only the safe ones, which are few. `tsc` has no fixes.

## Output

Each tool prints its own output, unchanged, under a `== tool ==` header. The exit code is non-zero when anything is found.

![slopdash default output](https://raw.githubusercontent.com/r0charm/slopdash/main/docs/demo-default.svg)

`--agent` (see the image above) prints one `file:line:col: error rule: message help: fix` line per finding, so a coding agent can read and fix each one.

For a file instead, `--report findings.md` also writes the findings as a checklist grouped by file, each with its source line and fix hint, under a summary of counts by rule and by file:

```md
## src/sloppy.ts

- [ ] `13:12` **typescript(no-explicit-any)**: Unexpected `any`. Specify a different type.
  - code: `const x: any = data;`
  - fix: Use `unknown` instead, this will force you to explicitly, and safely, assert the type is correct.
```

## Use with agents

Give your coding agent this loop:

1. Run `npx @rocharm/slopdash . --report findings.md`.
2. Work through `findings.md`. Each item has the location, the rule, the source line and a fix hint.
3. Rerun until the exit code is `0`.

## What it checks

### tsc

- Runs once per `tsconfig.json` under the path. Configs only extended by others are skipped; a solution file (`"files": []`) stands for the projects it references.
- Uses the project's own TypeScript if installed, else the bundled one.
- No emit, no build needed for project references.
- Skipped, with a note, when there is no `tsconfig.json`.

### oxlint

Config: [`oxlintrc.json`](oxlintrc.json). Highlights:

- **Type safety**: no `any`, no non-null `!`, no unsafe assertions/assignments/calls/returns, strict boolean expressions, exhaustive `switch`, no floating or misused promises.
- **Complexity limits**: cyclomatic complexity 15, 50 lines per function, 300 lines per file, 4 params.
- **Anti-slop** (vendored from [anti-slop](vendor/anti-slop)): patterns typical of generated code, e.g. `filter().map()` chains, accumulator copies in `reduce`, widen-then-assert, dictionaries typed `Record<string, unknown>`, Jest/Vitest module mocking, runtime `typeof` checks instead of decoding at the boundary.

Ignored by default: `node_modules`, `dist` and similar build output, agent folders (`.claude`, `.cursor`, `.codex`, ...), and test code (`*.test.ts`, `*.spec.ts`, `__tests__/`, `__mocks__/`, `test/`, `tests/`, `e2e/`). Use `--tests` to include tests.

## What it does not do

- Change the audited repo: it only reports; fixes are yours or your agent's (`--agent`).
- Read your repo's own lint config: the rules are this package's `oxlintrc.json`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
