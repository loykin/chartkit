import { useMemo } from 'react'
import type { AlignedData, SeriesConfig, TimeSeriesSyncConfig } from '../types'
import { useVisibility } from '../../core/hooks/useVisibility'
import { numberStats } from '../../core/utils/numberStats'
import { useVisibilitySync } from './useVisibilitySync'

export interface SeriesStats {
  min:  number | null
  max:  number | null
  avg:  number | null
  last: number | null
  total: number | null
}

export interface LegendItem {
  id?:     string
  index:   number         // input series index (1-based; 0 = timestamps)
  label:   string
  color:   string
  unit?:   string
  visible: boolean
  value:   number | null  // value at current cursor position
  stats:   SeriesStats
}

const EMPTY_STATS: SeriesStats = { min: null, max: null, avg: null, last: null, total: null }

function computeStats(values: ArrayLike<number | null | undefined>): SeriesStats {
  const { min, max, count, last, total } = numberStats(values)
  return count ? { min, max, avg: total / count, last, total } : EMPTY_STATS
}

interface LegendStateOptions {
  datumIndex?: number | null
  sync?: TimeSeriesSyncConfig | false
  hiddenSeriesIds?: readonly string[]
  onHiddenSeriesIdsChange?: (ids: string[]) => void
}

export function useLegendState(
  series: SeriesConfig[],
  data: AlignedData,
  { hiddenSeriesIds, onHiddenSeriesIdsChange, sync = false, datumIndex }: LegendStateOptions = {},
) {
  // Stats recomputed when data or series count changes
  const stats = useMemo(
    () => series.map((_, i) => computeStats(data[i + 1] ?? [])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, series.length],
  )

  const { visibility, request } = useVisibility(series, hiddenSeriesIds, onHiddenSeriesIdsChange)
  const toggle = useVisibilitySync(sync, series, visibility, request)

  const items: LegendItem[] = series.map((s, i) => ({
    id:      s.id,
    index:   i + 1,
    label:   s.label,
    color:   s.color,
    unit:    s.unit,
    visible: visibility[i] ?? true,
    value:   datumIndex == null ? null : data[i + 1]?.[datumIndex] ?? null,
    stats:   stats[i] ?? EMPTY_STATS,
  }))

  return { items, visibility, toggle: (index: number) => toggle(index - 1) }
}
