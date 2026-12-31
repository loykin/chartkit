import type uPlot from 'uplot'
import type { ChartDatumEvent } from '../../core'
import type { BinResult } from '../types'
import { binIndex, binRect } from './binLayout'

export function resolveHistogramDatumEvent(
  chart: uPlot,
  event: MouseEvent,
  id: string,
  bins: BinResult,
): ChartDatumEvent<number> | null {
  const rect = chart.over.getBoundingClientRect()
  const localX = event.clientX - rect.left
  const localY = event.clientY - rect.top
  const { edges, counts } = bins
  const datumIndex = binIndex(bins, chart.posToVal(localX, 'x'))
  const x = edges[datumIndex]
  const y = counts[datumIndex]
  if (!Number.isFinite(x) || !Number.isFinite(y) || y === 0) return null
  const { top, bottom } = binRect(chart, bins, datumIndex)
  if (top === bottom || localY < top || localY > bottom) return null
  return { seriesId: id, datumIndex, x, y, clientX: event.clientX, clientY: event.clientY }
}
