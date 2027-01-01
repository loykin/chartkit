# ChartKit developer documentation

Users can start with [installation and examples](../README.md). Contributors can start with the [contributor guide](../AGENTS.md).
A problem in one chart may originate in another module. For example, if a histogram fails to resize,
see the [height mode regression](failures/rendering.md#r01) for the shared hook and all seven affected charts.

## Find a guide

| Question | Start here | Then check |
| --- | --- | --- |
| Does this feature belong in the library? | [Architecture and boundaries](architecture/overview.md) | [Component responsibilities](architecture/components.md) |
| Does the chart draw the wrong value? | [Rendering lifecycle](architecture/rendering.md) | [Rendering failures](failures/rendering.md) |
| Is the event target or selection range wrong? | [Shared contracts](reference/contracts.md) | [Interaction failures](failures/interaction.md) |
| Where should I implement a feature? | [Development workflow](playbooks/development.md) | [Adding and changing charts](playbooks/chart.md) |
| What should I verify? | [Running tests and choosing coverage](playbooks/testing.md) | [Reviewing changes](playbooks/review.md) |
| Has this issue occurred before? | [Failure index and reporting guide](failures/README.md) | [Design decisions](decisions/README.md) |

## Maintaining the documentation

| Information | Location | When to update |
| --- | --- | --- |
| Public options, defaults, and examples | [Root README](../README.md#props) | Public API changes |
| Types and public import paths | [Public entry point](../src/index.ts) and each chart's `types.ts` | Type or export changes |
| Behavior shared across charts | [Shared contracts](reference/contracts.md) | Compatibility requirements change |
| State ownership and data flow | [Architecture](architecture/components.md) | Module boundaries or consumers change |
| Recurring development tasks | [Playbooks](playbooks/development.md) | Development or verification procedures change |
| Reproduced defects and regression coverage | [Failure history](failures/README.md) | A defect is fixed or recurs |
| Rationale for long-term design choices | [Decision records](decisions/README.md) | A decision is adopted or superseded |

Keep each rule in one place and link to it elsewhere.
Consult contracts and tests for current behavior after a fix. Keep temporary notes and execution logs out of permanent documentation.
