import { useMemo } from 'react'
import { numberStats } from '../../core/utils/numberStats'
import type { BinResult } from '../types'
import { binIndex, binRange } from '../utils/binLayout'

export function useBins(values: number[], binCount?: number, normalize = false): BinResult {
  return useMemo(() => {
    const { min, max, count } = numberStats(values)
    if (!count) return { edges: [], counts: [], binWidth: 0 }

    const k = Math.max(1, binCount && Number.isFinite(binCount) ? Math.floor(binCount) : Math.ceil(Math.log2(count) + 1))
    const binWidth = (max - min || 1) / k
    const edges = Array.from({ length: k }, (_, i) => min + i * binWidth)
    const counts = new Array<number>(k).fill(0)
    const bins = { edges, counts, binWidth }
    const upper = binRange(bins)[1]
    for (const value of values) {
      if (Number.isFinite(value)) counts[binIndex(bins, Math.min(value, upper))]++
    }
    if (normalize) {
      for (let i = 0; i < k; i++) counts[i] = counts[i] / count * 100
    }
    return bins
  }, [values, binCount, normalize])
}
