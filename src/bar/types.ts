import type { LegendPosition, BaseChartProps, ChartDatumEvent } from '../core'

export interface BarSeriesConfig {
  /** Stable identity used by runtime events. */
  id?:     string
  label:  string
  color:  string
  /** One value per category. Null = skip that bar */
  values: (number | null)[]
}

export interface BarChartProps extends BaseChartProps {
  /** Read-only series color key. Default 'none'. */
  legendPosition?: LegendPosition
  /** Show values outside grouped bars or inside stacked segments. Default false. */
  showValues?: boolean
  /** Category labels shown on the axis */
  categories: string[]
  series:     BarSeriesConfig[]
  /** Stack bars instead of grouping them side by side; negatives stack below zero. Default false */
  stacked?:   boolean
  /** Bar orientation. Default 'vertical' */
  orientation?: 'vertical' | 'horizontal'
  /** X-axis unit, used for values in horizontal charts. */
  xUnit?:     string
  /** Y-axis unit, used for values in vertical charts. */
  yUnit?:     string
  onDatumClick?: (event: ChartDatumEvent<string>) => void
  onDatumHover?: (event: ChartDatumEvent<string> | null) => void
}
