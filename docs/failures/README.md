# Failure history and regression tests

[Documentation index](../README.md) · [Fix workflow](../playbooks/development.md) · [Test coverage](../playbooks/testing.md)

Start with the chart showing the symptom and trace it to the responsible module and test.
Commit `78ac25a` introduced regression tests and fixes across charts.
R09–R12 cover earlier bar and scatter changes.

| Symptom | Records |
| --- | --- |
| Switching from parent height to fixed height leaves the size unchanged | [R01 Shared sizing](rendering.md#r01) |
| Loading an empty scatter plot throws an exception | [R02 Scatter initialization](rendering.md#r02) |
| Stat stops following parent size after error recovery | [R03 Observer target replacement](rendering.md#r03) |
| Heatmap tiles disappear or axis bounds are wrong | [R04 Cell size](rendering.md#r04) · [R05 Value range](rendering.md#r05) |
| A constant box plot touches the axis boundary | [R06 Equal values](rendering.md#r06) |
| Changing only the histogram unit leaves stale ticks | [R07 Redrawing](rendering.md#r07) |
| Gauge receives an invalid angle or radius | [R08 Gauge](rendering.md#r08) |
| Long bar labels are clipped or changing the formatter resets the chart | [R09 Axis padding](rendering.md#r09) · [R10 Formatters](rendering.md#r10) |
| Outer points or negative bars are clipped, or stacked segments overlap | [R11 Scatter](rendering.md#r11) · [R12 Bars](rendering.md#r12) |
| Movement along an unselected axis changes the range | [I01 Drag selection](interaction.md#i01) |
| Hover or clicks miss a single pie slice | [I02 Full circle](interaction.md#i02) · [I03 Direct clicks](interaction.md#i03) |
| Changing the pie legend leaves a stale tooltip or throws | [I04 Visible list changes](interaction.md#i04) |
| Large samples cause a RangeError | [R13 Statistics](rendering.md#r13) |
| Stacking changes a line value or a value on another axis | [R14 Mixed series](rendering.md#r14) |
| A missing gauge value produces a negative bar | [R15 Missing values](rendering.md#r15) |
| Updates change the zoom range or hover target | [R16 Time-axis updates](rendering.md#r16) |
| Clicking a histogram bar selects the wrong bin | [I05 Bins](interaction.md#i05) |
| Off-axis points are selectable or partially visible cells disappear | [I06 Bounds](interaction.md#i06) |
| Visibility changes before parent approval or fails to propagate to the group | [I07 Controlled state](interaction.md#i07) · [I08 Groups](interaction.md#i08) |

<a id="record"></a>
## Recording and retesting failures

1. For a known cause, add the recurrence conditions and what previous checks missed to the existing entry. For a new cause, assign a number under the relevant topic and link it in this table.
2. Under **Reproduction**, give the minimal input, action sequence, observed result, and expected result.
3. Under **Cause and fix**, link the code that produced the incorrect state or calculation, other affected charts, and the corrected logic.
4. Under **Regression tests**, include the test file and a name searchable with `-t`. Verify both the reproduced failure and normal behavior.
   Update file and line links when moving tests.
5. Explain any checks you could not run. Distinguish the coverage of manual visual checks from automated tests.

For example, run the following command from the repository root to check all seven charts for R01.

```bash
pnpm exec vitest run src/__tests__/chartLifecycle.test.tsx -t 'coalesces resizes'
```

## Gaps in verification

Coverage originally included only `.ts` files. The [Vitest configuration](../../vitest.config.ts) now includes `.tsx` component implementations.
During [final checks](../playbooks/testing.md#checks), run `pnpm test:coverage --coverage.reporter=text` and confirm that components
such as `PieCanvas.tsx` and `GaugeCanvas.tsx` appear in the report.
Coverage percentages alone cannot establish correct behavior or visual output.
