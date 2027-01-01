# Developing features and fixing bugs

[Documentation index](../README.md) · [Component responsibilities](../architecture/components.md) · [Review](review.md)

## Getting started

1. Describe the user's input and expected result in one sentence. Check the current default behavior.
2. Read the [shared contracts](../reference/contracts.md) and [failure history](../failures/README.md).
   Distinguish the actual requirement from any implementation suggested in the issue.
3. Trace the public props through source data, coordinate conversion, drawing, and event payloads.
   Identify the module that determines the value and the other charts that use it.
4. Check existing paths that compute the same value or store the same state.
   When adding an option, branch, or shared module, explain why the existing path cannot handle the case.

## Fixing bugs

1. Turn the actual failure into an automated test. Run it first and confirm that product behavior causes the failure.
   For example, fix a missing canvas mock method in the test environment.
2. Fix the first place that produces the wrong value. For a height transition issue, inspect the
   [shared creation path](../architecture/rendering.md) before changing height settings in seven individual charts.
3. Confirm that the same test passes and apply the same conditions to other affected charts.
   Verify normal behavior and the sequence of disabling and re-enabling the option.
4. Follow the [reporting procedure](../failures/README.md#record) to link the reproduction steps, cause, fix, and test.
   Keep the regression test after resolving the issue.

## Implementation rules

- Write code, identifiers, prop names, and comments in English. Comment only when the reason is unclear from the code.
- Use `interface` for object shapes and `type` for unions and aliases.
- Keep each chart's types, components, and utilities in its directory. Reuse `BaseChartProps` for shared props.
- Follow the [chart development workflow](chart.md) for public changes. Verify code and documentation together.
- Complete [testing](testing.md#checks) and [review](review.md) before finishing. Add design drafts to permanent documentation only when requested.
