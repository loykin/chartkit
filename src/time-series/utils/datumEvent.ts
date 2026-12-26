import type uPlot from 'uplot'
import type { ChartDatumEvent } from '../../core'
import type { AlignedData, SeriesConfig } from '../types'
import { findNearestChartSeries } from './nearestSeries'

interface DatumEventOptions {
  data: AlignedData
  series: readonly SeriesConfig[]
  toInputSeriesIndex: (chartSeriesIndex: number) => number
  stacked?: boolean
}

export function resolveTimeSeriesDatumEvent(
  chart: uPlot,
  event: MouseEvent,
  options: DatumEventOptions,
): ChartDatumEvent<number> | null {
  const rect = chart.over.getBoundingClientRect()
  const datumIndex = chart.posToIdx(event.clientX - rect.left)
  if (datumIndex < 0 || datumIndex >= (options.data[0]?.length ?? 0)) return null

  const nearestChartIndex = findNearestChartSeries(
    chart, datumIndex, event.clientY - rect.top, options.stacked ? options : undefined,
  )
  if (nearestChartIndex === undefined) return null
  const inputIndex = options.toInputSeriesIndex(nearestChartIndex)
  const inputSeries = options.series[inputIndex]
  const x = options.data[0]?.[datumIndex]
  const y = options.data[inputIndex + 1]?.[datumIndex]
  if (!inputSeries || typeof x !== 'number') return null

  return {
    seriesId: inputSeries.id ?? String(inputIndex),
    datumIndex,
    x,
    y: typeof y === 'number' && Number.isFinite(y) ? y : null,
    clientX: event.clientX,
    clientY: event.clientY,
  }
}
