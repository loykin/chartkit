# Interaction failures

[Symptom index](README.md) · [Event contracts](../reference/contracts.md) · [Running tests](../playbooks/testing.md#checks)

<a id="i01"></a>
## I01. Dragging along one axis emitted a zero-length range on the other

- **Reproduction** — Set `selectionMode="x"` on a time-series or candlestick chart. Dragging vertically with x held constant triggered a callback with identical start and end times.
- **Cause** — [selectionPlugin](../../src/core/plugins/selectionPlugin.ts) ignored a drag only when movement was small on both axes, regardless of selection mode. It also counted movement outside the plot.
- **Fix** — Clamp coordinates to the plot and require at least 4 CSS pixels of movement on each selected axis. In `xy` mode, both axes must qualify.
- **Regression tests** — [sorts and clamps a reversed drag](../../src/__tests__/plotUpdates.test.tsx#L71) checks both charts for ignored vertical movement, sorted reverse ranges, clamping, and unmount during a drag. [only emits valid ranges](../../src/__tests__/plotUpdates.test.tsx#L120) covers `none`, `y`, and `xy`.

<a id="i02"></a>
## I02. Hit testing missed a slice covering the entire pie

- **Reproduction** — Hide the first of two slices valued at 25 and 75. Hovering over or clicking the remaining slice failed to emit events.
- **Cause and fix** — [PieCanvas hitTest](../../src/pie/components/PieCanvas.tsx) normalized both endpoints to one revolution, collapsing a 360-degree interval to zero. It now aligns only the pointer angle with the drawing convention and compares the original slice endpoints.
- **Regression tests** — [hits a full circle](../../src/__tests__/panelInteractions.test.tsx#L16) checks that the remaining slice reports original index 1 and a 100% share. Clicking the donut hole must emit no additional event.

<a id="i03"></a>
## I03. Pie clicks required prior mouse movement

- **Reproduction** — Click a slice without a preceding movement event. The chart ignored clicks without hover history.
- **Cause and fix** — [PieCanvas](../../src/pie/components/PieCanvas.tsx) used the previous hover index as the click target. Both move and click handlers now pass current event coordinates to `locate`. The `sliceEvent` function combines the original index and percentage.
- **Regression tests** — [uses click coordinates](../../src/__tests__/panelInteractions.test.tsx#L31) verifies that a direct click reports the slice ID and percentage exactly once.

<a id="i04"></a>
## I04. Hiding a hovered slice left a tooltip pointing to a removed item

- **Reproduction** — With the tooltip open on the second slice, click its legend entry to hide it. A custom tooltip threw when reading the removed slice's label.
- **Cause and fix** — The previous index persisted after [PieChart](../../src/pie/PieChart.tsx) supplied the new visible list and before the [PieCanvas](../../src/pie/components/PieCanvas.tsx) reset effect ran. The tooltip now stores a list key derived from original indices and IDs and reads content only when the key matches the current list.
- **Regression tests** — [clears a hovered tooltip](../../src/__tests__/panelInteractions.test.tsx#L38) checks dismissal and the `null` notification. [recalculates visible percentages](../../src/__tests__/panelInteractions.test.tsx#L49) checks visibility and percentages after reordering.

<a id="i05"></a>
## I05. Histogram hit testing disagreed with the drawn bars

With two bins spanning 0 to 4, the axis ended at 2 and pointing at 1.6 selected the second bin.
The axis used only left edges and hit testing chose the nearest sample. Some painted pixels on a 2.7px bar also failed to register clicks.
Aggregation, axes, drawing, and events now share [bin boundaries and rectangles](../../src/histogram/utils/binLayout.ts).
See [final histogram edge](../../src/__tests__/chartContracts.test.tsx#L30), [right half](../../src/__tests__/chartContracts.test.tsx#L35), and [short histogram bar](../../src/__tests__/coordinateDatumEvents.test.ts#L47).

<a id="i06"></a>
## I06. Off-axis points were selectable and partially visible cells disappeared

Scatter events checked only distance, so nearby points outside the axes could be selected. Heatmaps checked only centers, excluding partially visible cells.
The [bounds check](../../src/core/utils/plotBounds.ts) now receives zero extent for points and the actual interval size for cells.
See [invisible scatter points](../../src/__tests__/chartContracts.test.tsx#L129) and [partially visible heatmap cell](../../src/__tests__/chartContracts.test.tsx#L45).

<a id="i07"></a>
## I07. The legend and chart diverged when the parent deferred hiding an item

While the controlled list remained unchanged, pie updated a ref and time series updated uPlot prematurely.
A second click could issue a different request, or a series could disappear while its legend entry stayed visible.
The [visibility hook](../../src/core/hooks/useVisibility.ts) requests controlled ID changes from the parent and derives visibility from confirmed inputs.
See [controlled pie](../../src/__tests__/chartContracts.test.tsx#L97) and [controlled time series](../../src/__tests__/chartContracts.test.tsx#L111).

<a id="i08"></a>
## I08. Legend clicks did not reach other charts in the same group

React legend changes failed to propagate despite synchronization being enabled. Unit tests of option conversion missed the issue.
The [synchronization hook](../../src/time-series/hooks/useVisibilitySync.ts) sends confirmed changes to the group and matches IDs even when series order differs.
[visibility across two charts](../../src/__tests__/chartContracts.test.tsx#L165) and [isolates cursor-only](../../src/__tests__/chartContracts.test.tsx#L184) also cover delayed parent updates and group isolation.
