# Design decision records

[Documentation index](../README.md) · [Current architecture](../architecture/overview.md)

Record the alternatives and rationale for choices that will constrain future changes.
Document routine defects and reproduction steps in the [failure history](../failures/README.md).

## Index

| Number | Decision | Status |
| --- | --- | --- |
| [0001](0001-bar-geometry.md) | Share bar segments and layout calculations between drawing and hit testing | Accepted |

## Writing a record

Create `NNNN-short-name.md` and link it here. When replacing an accepted decision, assign a new number,
link back to the original, and add a link to the replacement in the old record.
Update the contracts and responsibility tables to reflect current behavior.

1. **Status and evidence** — proposed, accepted, or superseded, with related changes
2. **Problem** — observed constraints and affected users
3. **Alternatives and decision** — options compared against the same criteria and reasons for the choice
4. **Consequences** — benefits, costs, and conditions for reconsideration
5. **Verification** — implementation locations and tests that enforce the decision
