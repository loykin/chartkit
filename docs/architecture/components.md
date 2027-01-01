# Component responsibilities

[Documentation index](../README.md) · [Shared contracts](../reference/contracts.md) · [Test coverage](../playbooks/testing.md)

## Shared modules

| Owner | Responsibility | Affected charts |
| --- | --- | --- |
| [useChart](../../src/core/hooks/useChart.ts) | Create, replace, and destroy uPlot instances, observe size, and update data | All seven uPlot charts below |
| [Visibility](../../src/core/hooks/useVisibility.ts) | Let the parent confirm controlled items by ID and track items without IDs by input order | Pie and time series. [Group propagation](../../src/time-series/hooks/useVisibilitySync.ts) applies only to time series |
| [Time selection](../../src/core/hooks/useTimeSelection.ts) | Keep time bounds independent of the latest selection callback | Time series and candlestick |
| [Number statistics](../../src/core/utils/numberStats.ts) | Compute range, count, sum, and last value from finite values | Time-series legend, histogram, and stat |
| [Signed stacking](../../src/core/utils/signedStack.ts) | Maintain separate positive and negative baselines on each axis | Categorical and time-series bars |
| [Plot bounds](../../src/core/utils/plotBounds.ts) | Check whether points and cells intersect the axis range | Scatter drawing and events, heatmap drawing |
| [Axis range](../../src/core/utils/resolveAxisRange.ts) · [Axis sizing](../../src/core/utils/axisSize.ts) | Reconcile automatic ranges with explicit bounds and measure tick labels | Axes using these helpers. Each chart computes its own data extent |
| [selectionPlugin](../../src/core/plugins/selectionPlugin.ts) | Clamp drag coordinates, convert ranges per axis, and remove global listeners | Time series and candlestick |
| [pointerEventPlugin](../../src/core/plugins/pointerEventPlugin.ts) | Register and remove pointer listeners and call chart-specific hit tests | Time series, bar, scatter, and histogram |
| [SeriesPlot](../../src/core/components/SeriesPlot.tsx) · [Legend layout](../../src/core/utils/legendLayout.ts) | Lay out bar and scatter plots with read-only legends, shared color swatches, and size limits | Time series and pie manage their own legend toggles |
| [ChartKitProvider](../../src/core/runtime/ChartKitProvider.tsx) | Merge formatter and tooltip defaults for a subtree | Formatters on all charts and tooltips on supported charts |
| [Theme observer](../../src/core/utils/themeObserver.ts) | Detect CSS variable changes that affect canvas drawing | uPlot charts, pie, and gauge |

## uPlot charts

| Component | Chart responsibilities | Related code |
| --- | --- | --- |
| [TimeSeriesChart](../../src/time-series/TimeSeriesChart.tsx) | Time range, dual axes, legend visibility, pinned tooltip, and overlays | [State hooks](../../src/time-series/hooks) · [Canvas](../../src/time-series/components/ChartCanvas.tsx) |
| [CandlestickChart](../../src/candlestick/CandlestickChart.tsx) | OHLCV values, active candle, and price and volume display | [Canvas](../../src/candlestick/components/CandlestickCanvas.tsx) |
| [BarChart](../../src/bar/BarChart.tsx) | Category grouping, signed stacking, orientation, and value labels | [Segments](../../src/bar/utils/barSegments.ts) · [Coordinates](../../src/bar/utils/barLayout.ts) · [Labels](../../src/bar/utils/barLabels.ts) |
| [ScatterChart](../../src/scatter/ScatterChart.tsx) | Per-series coordinates, point diameters, and nearest-point detection | [Canvas](../../src/scatter/components/ScatterCanvas.tsx) · [Hit testing](../../src/scatter/utils/datumEvent.ts) |
| [HistogramChart](../../src/histogram/HistogramChart.tsx) | Raw frequencies, percentage conversion, and bin events | [Binning](../../src/histogram/hooks/useBins.ts) · [Canvas](../../src/histogram/components/HistogramCanvas.tsx) |
| [HeatmapChart](../../src/heatmap/HeatmapChart.tsx) | Two-dimensional binning, axis bounds, and density colors | [Binning](../../src/heatmap/utils/binData.ts) · [Tiles](../../src/heatmap/utils/heatmapPaths.ts) |
| [BoxPlotChart](../../src/boxplot/BoxPlotChart.tsx) | Quartiles, whiskers, outliers by category, and value range | [Canvas](../../src/boxplot/components/BoxPlotCanvas.tsx) |

## Independent renderers

| Component | Output and state ownership |
| --- | --- |
| [PieChart](../../src/pie/PieChart.tsx) | React determines the original indices of visible slices and their total. [PieCanvas](../../src/pie/components/PieCanvas.tsx) computes angles, hit tests, and tooltip position. |
| [GaugeChart](../../src/gauge/GaugeChart.tsx) | [GaugeCanvas](../../src/gauge/components/GaugeCanvas.tsx) handles the 270-degree arc, threshold zones, resizing, and theme changes. |
| [StatChart](../../src/stat/StatChart.tsx) | Manages the DOM value and trend, SVG sparkline, and font size based on parent height. |
| [BarGaugeChart](../../src/bar-gauge/BarGaugeChart.tsx) | Displays pre-aggregated items in the DOM. The [range calculation](../../src/bar-gauge/utils.ts) determines the zero baseline and bar length. |
