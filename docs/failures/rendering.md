# Rendering failures

[Symptom index](README.md) · [Rendering lifecycle](../architecture/rendering.md) · [Running tests](../playbooks/testing.md#checks)

Use the test link text below as a Vitest `-t` filter.

<a id="r01"></a>
## R01. The previous parent height overrode a fixed height

- **Reproduction** — With `height="fill"`, resize the parent several times until the chart is 250px high. After switching to `height={180}`, the new chart remained 250px high.
- **Cause and fix** — [useChart](../../src/core/hooks/useChart.ts) always applied the last observed height during immediate recreation. It now applies that height only when `fillParent` is enabled. Width caching remains active.
- **Regression tests** — [coalesces resizes](../../src/__tests__/chartLifecycle.test.tsx#L83) checks the final size, previous observer cleanup, fixed height, and a single canvas for time series, candlestick, bar, scatter, box plot, heatmap, and histogram.

<a id="r02"></a>
## R02. An empty scatter plot threw during loading

- **Reproduction** — Passing `series={[]}` with `isLoading` caused uPlot to read `facets` from a nonexistent series.
- **Cause and fix** — [ScatterChart](../../src/scatter/ScatterChart.tsx) sent empty input to the canvas during loading. Without data it now preserves height and displays only the loader or empty state.
- **Regression tests** — The `scatter` case in [recovers from loading and errors](../../src/__tests__/chartLifecycle.test.tsx#L46) verifies that exactly one plot appears when data arrives.

<a id="r03"></a>
## R03. Stat kept observing a removed element after an error

- **Reproduction** — With `height="fill"`, switch Stat from normal to error and back. The observer continued watching the detached DOM element during the error.
- **Cause and fix** — The [StatChart](../../src/stat/StatChart.tsx) effect depended only on height mode. It now also depends on error state, stops observation during errors, and observes the new element on recovery.
- **Regression tests** — The `stat` case in [recovers from loading and errors](../../src/__tests__/chartLifecycle.test.tsx#L46) checks that no targets remain during errors or after unmount and only the current DOM element is observed after recovery.

<a id="r04"></a>
## R04. Heatmap tiles disappeared in single rows or columns

- **Reproduction** — A single cell or identical x or y values produced zero-length tiles or an exception during tick calculation.
- **Cause and fix** — The [tile calculation](../../src/heatmap/utils/heatmapPaths.ts) estimated size from distances between neighboring cells. [HeatmapCanvas](../../src/heatmap/components/HeatmapCanvas.tsx) now supplies the input `xBinSize` and `yBinSize` and extends axes to the cell edges.
- **Regression tests** — [draws finite nonempty heatmap tiles](../../src/__tests__/plotUpdates.test.tsx#L27) checks the number of nonempty tiles, finite coordinates, and nonzero width and height for single cells, single rows, single columns, and sparse grids.

<a id="r05"></a>
## R05. The heatmap ignored explicit bounds

- **Reproduction** — The chart used automatic bounds even with `yMin={-20}` and `yMax={20}`.
- **Cause and fix** — [HeatmapChart](../../src/heatmap/HeatmapChart.tsx) failed to forward the bounds. The [axis configuration](../../src/heatmap/components/HeatmapCanvas.tsx) now combines cell edges and explicit values using `resolveAxisBounds`.
- **Regression tests** — [respects heatmap value bounds](../../src/__tests__/plotUpdates.test.tsx#L110) checks that removing explicit bounds and setting the y cell size to 10 restores automatic bounds of `[-5, 15]` for centers at 0 and 10.

<a id="r06"></a>
## R06. Constant box plots touched the axis boundary

- **Reproduction** — Removing outliers from a box with all statistics equal to 5 eliminated automatic padding.
- **Cause and fix** — [BoxPlotCanvas](../../src/boxplot/components/BoxPlotCanvas.tsx) used 8% of the spread as padding, so a zero spread collapsed the range. Equal values now use the shared `resolveAxisRange`.
- **Regression tests** — [keeps constant boxes visible](../../src/__tests__/plotUpdates.test.tsx#L9) toggles outliers and verifies that 5 maps to a finite coordinate inside the axis bounds.

<a id="r07"></a>
## R07. Changing only the histogram unit left stale ticks

- **Reproduction** — Keep `values` and `bins` unchanged and switch `xUnit` from `ms` to `seconds`.
- **Cause and fix** — [HistogramCanvas](../../src/histogram/components/HistogramCanvas.tsx) updated only a ref and skipped redrawing when data stayed the same. Changes to units and normalization now trigger redraws.
- **Regression tests** — [redraws histogram axis units](../../src/__tests__/plotUpdates.test.tsx#L56) and [updates histogram data](../../src/__tests__/plotUpdates.test.tsx#L40) check new ticks and updated bin events on the same instance.

<a id="r08"></a>
## R08. The gauge received invalid angles or radii

- **Reproduction** — Setting both bounds to 5 caused division by zero in the angle calculation. At zero container width, subtracting padding produced a negative radius.
- **Cause and fix** — [GaugeCanvas](../../src/gauge/components/GaugeCanvas.tsx) assumed a positive range and sufficient space. It now uses the starting angle for nonpositive ranges and skips drawing when the radius is zero or negative.
- **Regression tests** — [constant gauge range](../../src/__tests__/panelInteractions.test.tsx#L116) and [collapsed container](../../src/__tests__/panelInteractions.test.tsx#L123) verify finite angles and resumed drawing when the container expands.

<a id="r09"></a>
## R09. Horizontal bars lacked padding for long labels

- **Reproduction** — Display long strings at positive and negative bar ends, then reduce the width. The labels ran out of space.
- **Cause and fix** — A fixed x-range array overrode the result of `setScale` after measurement. [BarCanvas](../../src/bar/components/BarCanvas.tsx) now uses an adjustable value axis when grouped labels are enabled. The [padding calculation](../../src/bar/utils/barLabels.ts) starts from the original range and preserves explicit bounds.
- **Regression tests** — [reserves room for formatted ends](../../src/__tests__/chartRendering.test.tsx#L397) checks that resizing from 400 to 380 and back to 400 preserves padding at both ends and restores the original range.

<a id="r10"></a>
## R10. Replacing a bar formatter recreated the chart

- **Reproduction** — Enable `showValues` and change only the value formatter while keeping the data unchanged. This created a new uPlot instance.
- **Cause and fix** — The options factory depended on the formatter. [BarCanvas](../../src/bar/components/BarCanvas.tsx) now reads the latest formatter from a ref and the [plugin](../../src/bar/utils/barPlugin.ts) updates measurements when the formatter changes.
- **Regression tests** — [draws original segment values](../../src/__tests__/chartRendering.test.tsx#L379) checks that all four combinations of orientation and grouping or stacking retain the instance and draw original values in the new format.

<a id="r11"></a>
## R11. The outermost scatter points were clipped

- **Reproduction** — Point centers lay on the x-axis boundaries, clipping half of each point. The documentation described the diameter as a radius.
- **Cause and fix** — [ScatterCanvas](../../src/scatter/components/ScatterCanvas.tsx) omitted the shared range calculation on the x-axis. Both axes now have padding and the [type description](../../src/scatter/types.ts) specifies diameter.
- **Regression tests** — [outermost scatter points](../../src/__tests__/chartRendering.test.tsx#L47) checks padding on both axes, including a single point and identical coordinates. Verify large points visually for clipping.

<a id="r12"></a>
## R12. Negative bars touched the axis or stacked segments overlapped

- **Reproduction** — Mixed signs left one side without padding or caused positive and negative values to cancel in the total.
- **Cause and fix** — [Bar segments](../../src/bar/utils/barSegments.ts) now separate values by sign and share the results across axes, drawing, and hit testing. [Decision 0001](../decisions/0001-bar-geometry.md) records the alternatives.
- **Regression tests** — [longest bar on each side](../../src/__tests__/chartRendering.test.tsx#L59), [mixed-sign stack](../../src/__tests__/chartRendering.test.tsx#L78), and [hits the stacked bar](../../src/bar/utils/barSegments.test.ts#L27) check both range limits and the original segment values and IDs.

<a id="r13"></a>
## R13. Long arrays caused a RangeError during rendering

Spreading 250,000 samples into function arguments exceeded the argument limit. Statistics are computed even when the legend is hidden.
[Shared statistics](../../src/core/utils/numberStats.ts) now use a single pass. The [candle volume calculation](../../src/candlestick/utils/candlestickPlugin.ts) scans only the visible range for its maximum.
See [large series](../../src/__tests__/chartContracts.test.tsx#L66), [large histogram](../../src/__tests__/chartContracts.test.tsx#L61), and [large stat](../../src/__tests__/chartContracts.test.tsx#L146).

<a id="r14"></a>
## R14. Stacking added bar values to lines in mixed time series

With stacking enabled, a bar at 3 and a line at 20 produced a line at 23. The calculation summed all columns in reverse order and hit testing treated every column as a bar.
[Layout](../../src/time-series/utils/stackSeries.ts) determines series order and axes. Only bars use [signed stacking](../../src/core/utils/signedStack.ts).
[mixed bar stack](../../src/__tests__/chartContracts.test.tsx#L11) and [isolates bar stacks by axis](../../src/__tests__/chartContracts.test.tsx#L226) verify values and events.

<a id="r15"></a>
## R15. A missing bar gauge value appeared negative

On a range from -100 to 100, mapping a missing value to the left edge produced a bar spanning 50% of the range.
The [range calculation](../../src/bar-gauge/utils.ts) now places both endpoints at the zero baseline and marks the percentage as missing.
See [missing bar gauge](../../src/__tests__/chartContracts.test.tsx#L7).

<a id="r16"></a>
## R16. Time data updates reset zoom or moved hover to a new value

Data and selection callbacks were dependencies of the options factory, causing instance replacement.
After the instance was retained, the old pixel coordinates selected a new timestamp.
[Time selection](../../src/core/hooks/useTimeSelection.ts) separates bounds from callbacks. The [update path](../../src/core/hooks/useChart.ts) distinguishes automatic axes from fixed or zoomed axes.
Unconditionally clearing the previous position dismissed the tooltip on every refresh. Skipping cursor updates while zoomed left stale candle closing prices.
A [timestamp lookup](../../src/core/utils/timeCursor.ts) now clears hover only when the previous timestamp disappears.
Range restoration and cursor updates run together, and the [candlestick chart](../../src/candlestick/CandlestickChart.tsx) reads display values from current data.
[refreshes stationary](../../src/__tests__/chartContracts.test.tsx#L243) checks automatic and zoomed ranges on both charts.
See also [preserves an internally set x range](../../src/__tests__/chartContracts.test.tsx#L77), [automatic time bounds](../../src/__tests__/chartContracts.test.tsx#L204), [retains time plots](../../src/__tests__/chartContracts.test.tsx#L214), and [discards a stale candle](../../src/__tests__/plotUpdates.test.tsx#L141).
