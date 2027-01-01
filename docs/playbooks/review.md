# Reviewing changes

[Documentation index](../README.md) · [Test coverage](testing.md) · [Past failures](../failures/README.md)

Start with `git status --short` to include new files. Read callers of changed functions alongside existing tests.

| Change | Questions | Evidence |
| --- | --- | --- |
| `src/core/` | Do other charts using the module work under the same conditions? | [Component responsibilities](../architecture/components.md) and integration tests for each consumer |
| New state, cache, or ref | Where does the original value come from? Can stale values survive data replacement or error recovery? | Values before and after updates, creation and cleanup counts, calls to obsolete callbacks |
| New branch or option | Does behavior hold when omitted, disabled, or re-enabled? Can duplicate calculations be removed? | Existing callers and option transition tests |
| Coordinates or drawing | Does the event identify the item at the displayed position? Are CSS pixels and device pixels handled separately? | [Coordinate conversion](../architecture/rendering.md), actual clicks, and browser output |
| Types or public entry point | Do existing imports and props still work? Are runtime callbacks kept out of persisted data? | [Public entry point](../../src/index.ts), [contracts](../reference/contracts.md), and type checks |
| Documentation or tests | Have reproduction conditions changed? Have assertions that exposed the failure been weakened? | Run each symptom-specific test and check code and test links |

## Completion criteria

- Confirm that each bug test fails before the fix and passes afterward. Follow the same process for newly discovered defects.
- Run the [final checks](testing.md#checks). Document untested environments separately from remaining risks.
- Check the commit scope with `git diff --cached --check` and `git diff --cached --stat`.
  Exclude build output, local logs, and unrelated changes.

## Commit checklist

1. Stage only the intended files. Review `git diff --cached` and run `node scripts/commit-check.mjs prepare`.
2. Fill in each generated line in `.working/commit-checklist.md` with distinct evidence after the colon.
   Cite concrete files, consumers, observed values or tests. Explain inapplicable checks with `N/A - reason`.
   The hook derives required sections from staged paths, including both sides of renames, and follows source links
   in failure and decision records. It checks headings against staged documents. Keep the rules in those guides.
3. Run `git commit`. The hook checks the staged snapshot in a temporary directory with a frozen pnpm install,
   validates internal documentation, checks imports against [package boundaries](../architecture/overview.md),
   runs hook and library tests, builds the library (including type checks and lint),
   and type-checks and builds the playground. See `.working/verification.json` for the latest attempt until commit succeeds.
4. Retry unchanged commits with the same evidence. If HEAD or the staged tree changes, review the new diff
   and run `node scripts/commit-check.mjs prepare --replace` to discard stale answers. Successful commits clear both files.
