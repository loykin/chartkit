# Shared behavior and compatibility

[Documentation index](../README.md) · [Public types](../../src/index.ts) · [Public props table](../../README.md#props)

## Shared inputs and state

- In [BaseChartProps](../../src/core/types.ts), a numeric `height` sets a fixed pixel height. Use `'fill'` to fill a parent with a defined height.
  `yMin` and `yMax` set the value range. Horizontal bars use the x-axis for values.
- `LineStyle` accepts `width`, `stroke`, and `dash`. `AxisConfig` configures axis lines and ticks independently.
  `Threshold` has `value` and `color`. Time-series lines also support `label`, `width`, and `dash`.
- The `ChartStateRenderers` slots `renderError`, `renderLoading`, and `renderEmpty` are runtime callbacks.
  Errors take precedence. Loading suppresses the empty state. Each chart exposes only applicable slots.
  Stat displays `null` as missing and accepts zero as a valid value.
- `ChartKitProvider` supplies formatter and tooltip defaults to its subtree. Local chart settings take precedence
  over the nearest provider, which overrides more distant providers for the fields it specifies.
  The `value`, `time`, `label`, and `percentage` callbacks in [ChartFormatters](../../src/core/runtime/types.ts) receive the chart type and display purpose.

## Events and identity

`ChartDatumEvent` carries the series identifier, original data index, x and y values, and client coordinates.
Without an `id`, `BarSeriesConfig` and `ScatterSeriesConfig` use the series index as a string.
Supply a unique `id` to track the same series across reordering.
Connect event handlers, render functions, formatters, and synchronization settings at runtime.

| Chart | Behavior to preserve |
| --- | --- |
| Bar | Positive and negative values stack outward from zero in opposite directions. Events and `showValues` use original segment values. Place grouped labels beyond bar ends and stacked labels inside segments. Omit labels that do not fit. |
| Scatter | `pointSize` is the diameter in CSS pixels. Each `xs[i]` and `ys[i]` pair defines one point. |
| Bar and scatter | The read-only legend uses `LegendPosition` and defaults to `'none'`. Bar `showValues` defaults to `false`. |
| Histogram | With `normalize` enabled, displayed and reported y values are percentages of finite samples. The x value is the bin's left edge. |
| Heatmap | `binHeatmap` returns cells in y order within each x column. Single rows and columns retain the supplied cell size. |
| Pie | `hiddenSliceIds` and `onHiddenSliceIdsChange` use IDs. Only visible, positive, finite values contribute to the total. Event `sliceIndex` refers to input order before hiding slices. |
| Bar gauge | Each `BarGaugeItem` has a unique ID, pre-aggregated value, label, and optional range, color, and thresholds. Clicks return the original item even when the bar length is clamped. |

## Time axes and tooltips

- `AlignedData` consists of equal-length arrays in the form `[timestamps, series1, series2, ...]`. Timestamps are Unix seconds.
  `SeriesConfig.label` and `color` control presentation. The `id` identifies the series when supplied.
  `barStack` stacks only bars, separately by axis and sign. Lines, areas, and points retain their original values and event identities.
  `spanGaps=true` connects missing intervals. A number sets the maximum gap in seconds to connect.
- Control visibility with `hiddenSeriesIds` and `onHiddenSeriesIdsChange`. Series without IDs use internal indices.
  In table legends, `legendColumns` selects `LegendColumn` statistics from `min`, `max`, `avg`, `last`, and `total`.
- Only charts grouped explicitly by `TimeSeriesSyncConfig.id` share the cursor. Use `series` to configure series synchronization.
  `TimeSeriesMarker` and `TimeSeriesRegion` are stateless. Their hover callbacks receive `null` when hover ends.
- `TooltipPolicy` selects all visible items or the nearest visible item, then applies `maxItems`.
  Custom selection receives `nearestItem`. Use `TooltipPayload.unpin` to release a tooltip pinned with `pinnable`.
  Wrap custom content in `ChartTooltip` and enable `interactive` for pointer input.
- `CandlestickDataPoint` contains `time`, `open`, `high`, `low`, `close`, and optional `volume`.
  Zero volume is valid. Use `showXAxis` to hide duplicate time axes across adjacent panels.
- Time-series and candlestick charts report drag ranges in ascending order for each selected axis. Use `none` to disable selection.
  See the [selection regression](../failures/interaction.md#i01) for boundary cases by axis.
