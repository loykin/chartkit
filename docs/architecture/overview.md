# Architecture and boundaries

[Documentation index](../README.md) · [Component responsibilities](components.md) · [Rendering](rendering.md)

ChartKit maps input data to screen coordinates and handles user interactions.
The application chooses what to query, which units to use, and where to store selections.

## Where changes belong

1. The application handles queries, permissions, annotation storage, and screen-specific business rules.
2. Keep calculations whose meaning varies by chart in that chart's directory.
   For example, [bar segments](../../src/bar/utils/barSegments.ts) determine the start and end of grouped and stacked bars.
3. Put sizing, style resolution, formatter defaults, and coordinate selection in [core](../../src/core/index.ts) when they have
   the same meaning across charts. Shared modules must remain independent of chart-specific input shapes.
4. Before adding an option, check whether an existing formatter, render slot, or event meets the need.
   The chart handles calculations that depend on measured geometry, such as axis padding.

## Package boundaries

| Path | Purpose |
| --- | --- |
| [src/index.ts](../../src/index.ts) | Public components, types, and utilities |
| [src/styles/index.css](../../src/styles/index.css) | Base uPlot styles and theme variables |
| [package.json](../../package.json) · [tsup configuration](../../tsup.config.ts) | Distribution paths for ESM, CJS, type declarations, and styles |
| [Playground](../../playground/src/App.tsx) | Interactive examples and visual checks in Vite |
| [Tests](../../src/__tests__) | Shared contracts and integration behavior across charts. Unit tests also live alongside implementations. |

Consumers import from `@loykin/chartkit` and `@loykin/chartkit/styles`.
`src/core/index.ts` is internal. Never edit generated files in `dist/` directly.
Use Tailwind only in the playground.
