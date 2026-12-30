# ChartKit — AI Agent Instructions

## Project Overview

- **Package**: `@loykin/chartkit`
- **Description**: React chart library built on [uPlot](https://github.com/leeoniya/uPlot) — canvas-based, fast, themeable via CSS variables
- **Stack**: React 19, uPlot, TypeScript, tsup, Vitest
- **Monorepo**: root (library), `playground/` (Vite dev server)

## Commands

```bash
pnpm build          # type-check + eslint + tsup + CSS build
pnpm build:js       # tsup only
pnpm build:css      # CSS only
pnpm dev            # watch mode + playground dev server
pnpm type-check     # tsc --noEmit
pnpm lint           # eslint src
pnpm test           # vitest run
```

## Architecture

### Entry Points
- `src/index.ts` — public API exports (charts and types)
- `src/styles/index.css` — published as `@loykin/chartkit/styles`

### Source Layout
```
src/
  bar/           — BarChart (categorical, grouped/stacked, vertical/horizontal)
  bar-gauge/     — BarGaugeChart (final values, mixed-sign ranges, horizontal/vertical)
  boxplot/       — BoxPlotChart (box-and-whisker, outliers)
  candlestick/   — CandlestickChart (OHLC candles, volume overlay, zoom/selection)
  gauge/         — GaugeChart (270° speedometer, threshold zones)
  heatmap/       — HeatmapChart (density heatmap from flat scatter data)
  histogram/     — HistogramChart (auto-binning, normalization)
  pie/           — PieChart (pie and donut, center text, outside labels)
  scatter/       — ScatterChart (multi-series)
  stat/          — StatChart (big-number panel, sparkline, trend indicator)
  time-series/   — TimeSeriesChart (line/area/bars/points, dual y-axis, zoom/selection)
  core/          — BaseChartProps, shared types (Threshold, LineStyle, AxisConfig), optional defaults
  styles/        — index.css (CSS custom properties)
```

## Key Types & Patterns

- `BaseChartProps` — shared props: `height` (`number` for fixed px, `'fill'` to expand to parent container height), `yMin`, `yMax`, `gridStyle`, `axisStyle`, `isLoading`, `error`, and runtime-only empty/loading/error render slots
- `Threshold` — `{ value: number; color: string; label?; width?; dash? }`
- `BarGaugeItem` — final pre-aggregated value with stable `id`, label, range, color, and optional thresholds
- `LineStyle` — `{ width?: number; stroke?: string; dash?: number[] }`
- `AlignedData` — uPlot's format: `[timestamps, series1, series2, ...]` (all same length)
- `SeriesConfig` — per-series config for TimeSeriesChart: `{ id?, label, color, type?, unit?, yAxis?, ... }`; `id` is the stable runtime identity when supplied
- `TimeSeriesSyncConfig` — explicit time-series cursor group: `{ id, series? }`; charts are independent by default and `sync` is runtime-only
- `TimeSeriesMarker` / `TimeSeriesRegion` — stateless Unix-second overlays; `onMarkerHover` / `onRegionHover` report enter and leave (`null`); persistence and annotation CRUD remain consumer responsibilities
- Time-series visibility is controlled with `hiddenSeriesIds` / `onHiddenSeriesIdsChange`; stable IDs survive reorder, while ID-less series retain uncontrolled index-based behavior
- `TooltipPolicy` selects `all` or the cursor-nearest visible time-series item and applies `maxItems`; `pinnable` keeps the tooltip on a clicked datum, and `TooltipPayload.unpin` releases it; custom selection remains runtime-only and receives the cursor's `nearestItem`
- `SeriesConfig.spanGaps` — `true` connects line/area across nulls; a number is the maximum connected distance in seconds
- `LegendColumn` — table legend statistics (`min`, `max`, `avg`, `last`, `total`) selected with `legendColumns`
- Pie visibility uses `hiddenSliceIds` / `onHiddenSliceIdsChange`; visible percentages are recalculated from positive finite values, and slice/legend events preserve original input indices
- `CandlestickDataPoint` — `{ time, open, high, low, close, volume? }` with Unix-second timestamps; `CandlestickChart` supports a hideable x-axis for composing synchronized price/volume panes
- `ChartTooltip` — positioned, unstyled container for custom `renderTooltip` content; `interactive` enables pointer events while pinned
- `ChartKitProvider` — optional formatter and tooltip defaults for a chart tree; per-chart props take precedence
- `ChartFormatters` — optional `value`, `time`, `label`, and `percentage` callbacks used by every chart with chart and display-purpose context
- `ChartStateRenderers` — runtime-only `renderEmpty`, `renderLoading`, and `renderError` slots; charts expose only states that apply to them
- `ChartDatumEvent` — runtime-only stable series identity, original datum index/value, and client coordinates for pointer interaction
- `BarChart` and `ScatterChart` support a read-only `legendPosition` (default `'none'`) using the shared `LegendPosition` type and legend label formatter.
- `BarChart.showValues` defaults to false. Grouped labels sit beyond bar ends and stacked labels inside each segment. Use `formatters.value` with purpose `label`. Drawing, labels and hit tests share bar geometry.
- `BarSeriesConfig` / `ScatterSeriesConfig` — optional stable `id` used by datum events; index fallback preserves backward compatibility

## Styling

- CSS custom properties: `--background`, `--border`, `--muted-foreground`, `--destructive`
- No Tailwind in the library itself — only in the playground
- Override variables to match any design system

## Repository Boundaries

- `src/` contains the publishable library. `src/index.ts` defines the public API.
- `playground/` demonstrates and tests the library visually. Not part of the package.
- `dist/` is generated — never edit directly.

## Public API Rules

- Consumers import from `@loykin/chartkit` or `@loykin/chartkit/styles` only.
- Export every intended public component and its prop types from `src/index.ts`.
- Breaking changes to public exports or chart props require a major-version bump.

## Adding a New Chart Type

1. Create `src/<name>/` with `types.ts`, `<Name>Chart.tsx`, `index.ts`
2. Export from `src/index.ts`
3. Add a demo in `playground/src/App.tsx` and a sidebar entry in `NAV`

## Conventions

- No unnecessary comments — only when the WHY is non-obvious
- All code, identifiers, prop names, and comments in English
- Types use `interface` for object shapes, `type` for unions and aliases
- Each chart directory is self-contained: types, component, utils, index
- `BaseChartProps` covers shared props — do not duplicate `height`, `isLoading`, etc.

## Verification

### Regression prevention

- For every bug, including regressions found during development or review, add a permanent automated test. Reproduce the failure before fixing it and confirm the same test passes afterward.
- Trace shared code to its callers. Cover the affected behavior in other charts, including existing defaults and transitions such as enabling and disabling an option, resizing, or changing data and formatters.
- Verify observable results. For rendering and interaction bugs, exercise the chart integration as well as any isolated calculation. Keep a reproducible playground case for visual issues.
- Run the focused regression tests and the full `pnpm test` suite before committing. Investigate failures across the repository and preserve existing assertions unless the intended contract has changed.

### Checks

Run checks relevant to the change:

```bash
pnpm type-check
pnpm lint
pnpm test
pnpm build
```

For visual changes, also verify in the playground.

## Documentation

Keep docs in sync whenever code changes:

| What changed | What to update |
|---|---|
| New prop on `BaseChartProps` or any chart | `AGENTS.md` Key Types section + `README.md` props table |
| New chart type | `AGENTS.md` Source Layout + `README.md` |
| New shared type or pattern | `AGENTS.md` Key Types section |
| Public API added or removed | `README.md` |
| Non-trivial implementation design | Keep the public contract concise in `README.md`; add standalone design documents only when explicitly requested |
