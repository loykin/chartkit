import type React from 'react'
import type uPlot from 'uplot'
import type { LineStyle, AxisConfig, SelectionMode, SelectionResult, BaseChartProps, ChartDatumEvent, Threshold } from '../core'

// uPlot's aligned data format:
// [timestamps, series1, series2, ...]  — all arrays must be the same length.
// Timestamps are unix seconds (number).
export type AlignedData = uPlot.AlignedData

// Re-export shared chart primitives from core so consumers can import from one place
export type { LineStyle, AxisConfig, SelectionMode, SelectionResult, Threshold }

export type LegendPosition = 'top' | 'bottom' | 'left' | 'right' | 'none'

/**
 * 'list'  — colored labels in a row / column (default)
 * 'table' — structured table with Min / Max / Avg / Last columns
 */
export type LegendFormat = 'list' | 'table'

/** Statistic columns available in the table legend. */
export type LegendColumn = 'min' | 'max' | 'avg' | 'last' | 'total'

export interface TimeSeriesSyncConfig {
  /** Explicit synchronization group shared by related time-series charts. */
  id: string
  /** Synchronize series focus and visibility in addition to the cursor. Default true. */
  series?: boolean
}

export interface TooltipPolicy {
  mode?: 'all' | 'nearest'
  /** Maximum items after built-in or custom selection. */
  maxItems?: number
  /**
   * Click the plot to keep the tooltip in place and make its content interactive.
   * Click again or press Escape to release it. Default false.
   */
  pinnable?: boolean
}

export interface TooltipCursor {
  datumIndex: number
  timestamp: number | null
  x: number
  y: number
  /** Visible item closest to the cursor at this timestamp */
  nearestItem?: import('./hooks/useLegendState').LegendItem
}

export interface TimeSeriesMarker {
  id: string
  x: number
  label?: string
  color?: string
  width?: number
  dash?: number[]
}

export interface TimeSeriesRegion {
  id: string
  xStart: number
  xEnd: number
  label?: string
  color?: string
  opacity?: number
}

export interface SeriesConfig {
  /** Stable identity used by runtime events and controlled state. */
  id?: string
  /** Display name shown in the legend */
  label: string
  /** Line / fill color (hex or CSS color string) */
  color: string
  /** Value unit shown in legend cells, e.g. "ms", "%" */
  unit?: string
  /** Line stroke width in px (default 1.5) */
  width?: number
  /** Chart type for this series (default: 'line') */
  type?: 'line' | 'area' | 'bars' | 'points'
  /** Fill opacity 0–1. Defaults: area=0.15, bars=1 */
  fillOpacity?: number
  /** Vertical gradient fill — fades from fillOpacity at top to 0 at bottom (area only) */
  fillGradient?: boolean
  /** Show data point dots on line / area series. Default: false */
  pointShow?: boolean
  /** Dot radius in px (default 4, points type default 6) */
  pointSize?: number
  /** Bar width as a fraction of x-axis spacing 0–1 (default 0.6) */
  barWidth?: number
  /** Dash pattern, e.g. [4, 2] for dashed lines */
  dash?: number[]
  /**
   * Connect line / area series across null values. A number connects only
   * neighbouring observations at most that many seconds apart, which also breaks
   * the line where rows are missing. Default false.
   */
  spanGaps?: boolean | number
  /** Which y-axis to bind this series to (default: 'left') */
  yAxis?: 'left' | 'right'
}

export interface TimeSeriesChartProps extends BaseChartProps {
  // ── Data ─────────────────────────────────────────────────────────────────
  /** AlignedData: [timestamps, ...series] */
  data: AlignedData
  /** One entry per data series (data[1], data[2], …) */
  series: SeriesConfig[]

  // ── Layout ───────────────────────────────────────────────────────────────
  /** Where to render the legend (default 'bottom') */
  legendPosition?: LegendPosition
  /** Legend display mode (default 'list') */
  legendFormat?: LegendFormat
  /** Table legend columns in display order (default min, max, avg, last) */
  legendColumns?: readonly LegendColumn[]

  // ── Y-axis ───────────────────────────────────────────────────────────────
  /** Unit suffix on the primary y-axis, e.g. 'ms', 'req/s' */
  yUnit?: string
  /** How to display yUnit: 'label' = rotated axis label, 'tick' = appended to each tick (default 'label') */
  yUnitDisplay?: 'label' | 'tick'
  /** Unit suffix on the secondary (right) y-axis */
  yUnit2?: string
  /** Secondary y-axis minimum */
  y2Min?: number
  /** Secondary y-axis maximum */
  y2Max?: number

  // ── X-axis ───────────────────────────────────────────────────────────────
  /** Show date on a second line when it changes (default true) */
  xShowDate?: boolean
  /** Locale for date formatting (default: browser locale) */
  locale?: string

  // ── Cursor synchronization ───────────────────────────────────────────────
  /** Join an explicit uPlot synchronization group. Default false. */
  sync?: false | TimeSeriesSyncConfig

  // ── Series visibility ────────────────────────────────────────────────────
  /** Controlled hidden series identities. Series without an id remain uncontrolled. */
  hiddenSeriesIds?: readonly string[]
  /** Emits the next hidden ID set after legend or synchronized visibility changes. */
  onHiddenSeriesIdsChange?: (ids: string[]) => void

  // ── Datum interaction ────────────────────────────────────────────────────
  onDatumClick?: (event: ChartDatumEvent<number>) => void
  onDatumHover?: (event: ChartDatumEvent<number> | null) => void

  // ── Bar stacking ─────────────────────────────────────────────────────────
  barStack?: boolean

  // ── Thresholds ───────────────────────────────────────────────────────────
  /** Horizontal reference lines drawn on the primary y-axis */
  thresholds?: Threshold[]
  /** Stateless vertical event overlays in Unix seconds. */
  markers?: readonly TimeSeriesMarker[]
  /** Stateless x-range overlays in Unix seconds. */
  regions?: readonly TimeSeriesRegion[]
  onMarkerClick?: (marker: TimeSeriesMarker) => void
  onRegionClick?: (region: TimeSeriesRegion) => void
  /** Fires when the pointer enters another marker, and with null when it leaves. */
  onMarkerHover?: (marker: TimeSeriesMarker | null) => void
  /** Fires when the pointer enters another region, and with null when it leaves. Markers take precedence. */
  onRegionHover?: (region: TimeSeriesRegion | null) => void

  // ── Selection ────────────────────────────────────────────────────────────
  selectionMode?: SelectionMode
  onSelect?: (selection: { timeRange?: [number, number]; yRange?: [number, number] }) => void

  // ── Controlled time range ─────────────────────────────────────────────────
  timeRange?: [number, number]
  onTimeRangeChange?: (range: [number, number]) => void

  // ── Custom legend ────────────────────────────────────────────────────────
  renderLegend?: (items: import('./hooks/useLegendState').LegendItem[]) => React.ReactNode

  // ── Custom tooltip ───────────────────────────────────────────────────────
  renderTooltip?: (payload: TooltipPayload) => React.ReactNode
  /** Show and select tooltip items. `true` is equivalent to `{ mode: 'all' }`. Default true. */
  tooltip?: boolean | TooltipPolicy
  /** Runtime-only item selection hook. Overrides the built-in mode; maxItems still applies. */
  selectTooltipItems?: (
    items: readonly import('./hooks/useLegendState').LegendItem[],
    cursor: TooltipCursor,
  ) => readonly import('./hooks/useLegendState').LegendItem[]
}

/**
 * Payload passed to `renderTooltip`. All coordinates are relative to the
 * chart wrapper element so consumers can use them directly with
 * `position: absolute`.
 */
export interface TooltipPayload {
  /** Series values and stats at the current cursor position */
  items: readonly import('./hooks/useLegendState').LegendItem[]
  /** Unix timestamp (seconds) at cursor — null when cursor is off-chart */
  timestamp: number | null
  /** Original aligned-data index at the current cursor position */
  datumIndex: number
  /**
   * Cursor x in px relative to the chart wrapper div (y-axis space included).
   * Use as `style={{ left: x + offset }}` on an absolutely-positioned element.
   */
  x: number
  /**
   * Cursor y in px relative to the chart wrapper div.
   * Use as `style={{ top: y }}` on an absolutely-positioned element.
   */
  y: number
  /** True while the tooltip is pinned; its content then receives pointer events */
  pinned: boolean
  /** Release a pinned tooltip, e.g. after handling an action inside it */
  unpin: () => void
}
