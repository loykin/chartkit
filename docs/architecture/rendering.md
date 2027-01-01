# Rendering and lifecycle

[Component responsibilities](components.md) · [Rendering failures](../failures/rendering.md)

## uPlot instances

Each chart component checks its state and inputs. Its canvas component prepares data and options.
[useChart](../../src/core/hooks/useChart.ts) ties the uPlot instance to the lifetime of its DOM container.

| Change | Action | Details |
| --- | --- | --- |
| Initial mount | Create the chart on the next frame after `ResizeObserver` reports a positive width | Use the last size reported in the same frame. |
| Parent resize | Call `setSize` on the existing instance | Read parent height only with `fillParent`. Options determine fixed height. |
| Data replacement | Call `setData` when retaining the instance | Preserve explicit time bounds and zoom. Fit automatic axes that previously showed the full range to the new data. |
| Options factory, theme, or height mode change | Destroy the instance and recreate it immediately at the known size | Prevent the previous `fill` height from overriding a new fixed height. |
| Unmount | Stop observation, cancel scheduled frames, call `destroy`, and clear references | Clean up global listeners and pending work registered by plugins. |

Read the latest formatter or event callback from a ref when replacing it does not require a new instance.
Also request a redraw when the visible output changes. The [histogram unit regression](../failures/rendering.md#r07) and
[bar formatter regression](../failures/rendering.md#r10) test these requirements separately.

For time series and candlesticks, a new array or selection callback alone does not regenerate options when the time bounds are unchanged.
After data replacement, recompute hover at the pointer if the previous timestamp still exists. Otherwise clear it.
Look up a pinned timestamp again and retain the tooltip while it remains in range.
The legend uses the same data index as the tooltip.

## Input and display order

React computes [visibility](../../src/core/hooks/useVisibility.ts). Clicking a controlled item requests a change from the parent.
Drawing uses the confirmed list. Time-series groups propagate confirmed user changes by ID.
Items without IDs use their input index when both sides lack IDs. Never rebroadcast received changes.

[Time-series layout](../../src/time-series/utils/stackSeries.ts) establishes a single mapping between input and uPlot indices.
Stack only bars per axis, draw them back to front, then draw other series at their original values.
Visibility, pointer handling, and tooltips use the same mapping.

## Coordinates and axes

- [Histogram bins](../../src/histogram/utils/binLayout.ts) use the same boundaries for counting samples and hit testing.
  Only the last bin includes its right endpoint. Align bar edges in CSS pixels before converting to canvas coordinates.
- Hit testing uses CSS pixels. Subtract the origin of `chart.over.getBoundingClientRect()` from `clientX/Y`.
  The [selection plugin](../../src/core/plugins/selectionPlugin.ts) divides `bbox` by the device pixel ratio to derive bounds.
- Canvas shapes use `u.valToPos(value, axis, true)` for device pixel coordinates.
  [Bar layout](../../src/bar/utils/barLayout.ts) projects each segment into both coordinate systems.
- Bars need both segment endpoints, box plots need whiskers and outliers, and heatmaps need cell centers extended by half a cell in each direction.
  Each chart determines the extent passed to the [axis utility](../../src/core/utils/resolveAxisRange.ts).
- The [bar plugin](../../src/bar/utils/barPlugin.ts) recalculates padding only when text dimensions or available length change.
  After uPlot finishes resizing, adjust the axis only if the measurements and instance are still valid.

## Canvas and DOM

Pie and gauge charts each use their own canvas and `ResizeObserver`. Pie drawing and hit testing share angular intervals
and the inner radius. Skip gauge drawing when the radius is zero or negative.
Stat observes height only in `fill` mode. BarGauge uses CSS layout.

The `--chartkit-*` variables in the [stylesheet](../../src/styles/index.css) default to application theme values such as `--background`,
`--border`, `--muted-foreground`, and `--destructive`.
When adding a canvas color variable, check the [theme watch list](../../src/core/utils/themeObserver.ts) and the `theme changes` case in the [rendering tests](../../src/__tests__/chartRendering.test.tsx).
