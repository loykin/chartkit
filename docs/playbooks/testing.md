# Choosing and running tests

[Documentation index](../README.md) · [Regression cases](../failures/README.md) · [Reviewing changes](review.md)

## Coverage by change

When changing a shared module, identify its consumers using the [responsibility tables](../architecture/components.md) and a code search.
For example, run `rg 'useChart\(' src` to find callers and verify that the tests below exercise each path.

| Change | Cases to verify | Starting tests |
| --- | --- | --- |
| Shared calculations and visibility | Mixed series, dual axes, deferred parent updates, group isolation, large datasets, and bin boundaries | [chartContracts](../../src/__tests__/chartContracts.test.tsx) |
| Shared states and slots | Loading → populated → error → empty (where supported) → recovery → unmount. No observers should remain under StrictMode. | [chartLifecycle](../../src/__tests__/chartLifecycle.test.tsx), all 11 charts |
| `useChart` | Consecutive resizes, `fill` to fixed height, canvas count and height after recreation | [chartLifecycle](../../src/__tests__/chartLifecycle.test.tsx), seven uPlot charts |
| Time axes and selection | Cross-axis movement, reversed and out-of-bounds drags, interruption by unmount, candle replacement, and time-series reordering | [plotUpdates](../../src/__tests__/plotUpdates.test.tsx), time series and candlestick |
| Axes and bins | Equal values, outliers, single rows or columns, setting and clearing bounds, switching between counts and percentages | [plotUpdates](../../src/__tests__/plotUpdates.test.tsx), box plot, heatmap, and histogram |
| Bar coordinates and legends | Grouped and stacked bars, positive, negative, and missing values, both orientations, display changes, clicks, and hover | [barSegments](../../src/bar/utils/barSegments.test.ts), [barLabels](../../src/bar/utils/barLabels.test.ts), [chartRendering](../../src/__tests__/chartRendering.test.tsx) |
| Scatter, time-series, and bar legends | Moving and removing legends, preserving pointer targets, switching list and table modes, and series visibility | [chartRendering](../../src/__tests__/chartRendering.test.tsx) |
| Pie, gauge, stat, and bar gauge | Single slice, hiding and reordering, zero size and recovery, thresholds, trends, and original items in click events | [panelInteractions](../../src/__tests__/panelInteractions.test.tsx) |
| Provider, theme, and tooltips | Nested defaults, sibling isolation, local precedence, theme token changes, pinning and unpinning | [runtimeDefaults](../../src/__tests__/runtimeDefaults.test.tsx), [panelInteractions](../../src/__tests__/panelInteractions.test.tsx), [chartRendering](../../src/__tests__/chartRendering.test.tsx) |

## Writing tests

- Test numerical calculations alongside their utilities. Check input order, zero, missing values, and boundary inclusion.
- Rerender into the same React root for state transitions. Remounting can hide stale state.
- [chartHarness](../../src/__tests__/chartHarness.ts) runs real React and uPlot in jsdom.
  Read `modules` after setting up globals. Update with `render` and wait for scheduled frames with `settle`.
  Inspect axes and instances with `latest()` and check observation targets and cleanup with `observers`.
- Canvas and `Path2D` record calls. Check actual font widths, pixel clipping, and CSS layout in a browser.
  Where needed, send `mousemove → mousedown → mouseup → click`. Separately test clicks without prior movement, as on touchscreens.

<a id="checks"></a>
## Final checks

Run these commands from the repository root. The first illustrates how to isolate a failure.

```bash
pnpm exec vitest run src/__tests__/chartLifecycle.test.tsx -t 'coalesces resizes'
pnpm type-check
pnpm lint
pnpm test
pnpm build
```

For changes affecting the playground or public types, also run `pnpm --dir playground exec tsc --noEmit` and
`pnpm --dir playground run build`. The `pnpm build:js` and `pnpm build:css` commands run partial builds.

Check coverage with `pnpm test:coverage --coverage.reporter=text-summary`.
The [configuration](../../vitest.config.ts) includes `.ts` and `.tsx` files and excludes tests, test helper directories, and `index.ts`.
Check that both runs cover the same files before comparing percentages.

## Browser checks

Open the [playground](../../playground/src/App.tsx) with `pnpm dev`. Keep a reproducible example for visual changes.

- In **Stat / Gauge / Bar**, switch delta data, orientation, stacking, and value labels. Check clicks on negative bars.
- In **Pie / Donut**, hide all but one slice and hover over it. Distinguish the original value from the displayed 100% share.
- On **time axes**, keep the pointer still and replace values at the same timestamps. Check ordinary hover, pinned values, drag zoom, and dismissal when the timestamp disappears.
- In **Histogram**, change the bin count and percentage mode. Click the right half of a short bar and check Last bin.
- In **Heatmap**, change the x and y cell sizes and inspect the cells and ticks at the range limits.
- In **height="fill"**, resize the parent. In **States**, check loading, error, and empty states.
