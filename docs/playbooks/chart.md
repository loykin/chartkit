# Changing charts and public APIs

[Documentation index](../README.md) · [Design boundaries](../architecture/overview.md) · [Shared contracts](../reference/contracts.md)

## Changing an existing chart

- First check whether formatters can handle presentation, render slots can replace content, or events can report input.
- Define the default and behavior when a new prop is omitted. Test that existing callers get the same results.
  Breaking changes to public exports or props require a major version bump.
- Inherit shared props such as `height` and `isLoading` or use `Pick` for the subset needed.
  Verify that new props reach the canvas and plugins and that subsequent updates take effect.
- Update the [public props table](../../README.md#props) and relevant examples. Update the [contracts](../reference/contracts.md) for shared types or behavior
  and the [responsibility tables](../architecture/components.md) when module ownership changes.

## Adding a chart

1. Create `src/<name>/types.ts`, `<Name>Chart.tsx`, and `index.ts`. Isolate complex calculations for independent testing.
2. Consult the [rendering lifecycle](../architecture/rendering.md) to choose uPlot, direct canvas drawing, or DOM and SVG.
   Define how to handle missing values, zero, negatives, identical values, a single item, and resizing.
3. Export the component and public prop types from [src/index.ts](../../src/index.ts).
4. Add an example, a `DemoId`, a `NAV` entry, and a route to the [playground](../../playground/src/App.tsx).
   Use the package's public imports in the example.
5. Register the chart in the [lifecycle scenarios](../../src/__tests__/chartLifecycle.test.tsx) and verify chart-specific behavior.
   Update [test coverage](testing.md), the [responsibility tables](../architecture/components.md), and the [README](../../README.md).
