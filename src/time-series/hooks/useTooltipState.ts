import { useCallback, useEffect, useRef, useState } from 'react'
import type uPlot from 'uplot'
import type { AlignedData, TooltipCursor } from '../types'
import { findNearestChartSeries } from '../utils/nearestSeries'

export interface TooltipState extends Omit<TooltipCursor, 'nearestItem'> {
  nearestItemIndex?: number
  /** Plot area bounds within the chart wrapper, used to draw the pinned guide line. */
  plotTop: number
  plotHeight: number
}

interface TooltipStateOptions {
  data: AlignedData
  pinnable: boolean
  stacked: boolean
  toChartSeriesIndex: (index: number) => number
  updateValues: (chart: uPlot, dataIndex: number | null) => void
}

function readTooltip(
  chart: uPlot,
  datumIndex: number,
  left: number,
  top: number,
  { data, stacked, toChartSeriesIndex }: TooltipStateOptions,
): TooltipState {
  // The stacked draw order is a reversal, so the same mapping converts in both directions.
  const toInputSeriesIndex = (chartIndex: number) => toChartSeriesIndex(chartIndex) - 1
  const nearestChartIndex = findNearestChartSeries(
    chart, datumIndex, top, stacked ? { data, toInputSeriesIndex } : undefined,
  )
  const nearestItemIndex = nearestChartIndex === undefined
    ? undefined
    : toInputSeriesIndex(nearestChartIndex)

  return {
    // Offset from the plot area (u.over) to the full wrapper (u.wrap)
    x: left + (chart.over.offsetLeft ?? 0),
    y: top + (chart.over.offsetTop ?? 0),
    timestamp: chart.data[0]?.[datumIndex] ?? null,
    datumIndex,
    nearestItemIndex,
    plotTop: chart.over.offsetTop ?? 0,
    plotHeight: chart.over.offsetHeight ?? 0,
  }
}

/** Tracks the tooltip under the cursor and, when enabled, pins it to a datum on click. */
export function useTooltipState(options: TooltipStateOptions) {
  const optionsRef = useRef(options)
  optionsRef.current = options

  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const [pinnedState, setPinnedState] = useState(false)
  const tooltipRef = useRef<TooltipState | null>(null)
  const pinnedRef = useRef(false)
  const pinnedDataRef = useRef<AlignedData | null>(null)
  const isPinned = () => pinnedRef.current && optionsRef.current.pinnable

  const show = useCallback((next: TooltipState | null) => {
    tooltipRef.current = next
    setTooltip(next)
  }, [])

  const setPinned = useCallback((next: boolean) => {
    pinnedRef.current = next
    setPinnedState(next)
  }, [])

  const handleCursorMove = useCallback((chart: uPlot, datumIndex: number | null) => {
    if (isPinned()) return
    optionsRef.current.updateValues(chart, datumIndex)
    const left = chart.cursor.left ?? -1
    const top = chart.cursor.top ?? -1
    show(left < 0 || datumIndex === null
      ? null
      : readTooltip(chart, datumIndex, left, top, optionsRef.current))
  }, [show])

  const unpin = useCallback(() => {
    if (!pinnedRef.current) return
    setPinned(false)
    show(null)
  }, [setPinned, show])

  const handleClick = useCallback((chart: uPlot, left: number, top: number) => {
    // uPlot updates its cursor on the next frame, so a tap can arrive before any
    // cursor event. Resolve the datum from the click itself.
    const datumIndex = chart.posToIdx(left)
    const next = readTooltip(chart, datumIndex, left, top, optionsRef.current)
    const willPin = !isPinned() && next.nearestItemIndex !== undefined
    optionsRef.current.updateValues(chart, datumIndex)
    pinnedDataRef.current = optionsRef.current.data
    setPinned(willPin)
    show(next)
  }, [setPinned, show])

  /** Keep a pinned tooltip on its timestamp after data, range, or size changes. */
  const handleDraw = useCallback((chart: uPlot) => {
    const current = tooltipRef.current
    if (!isPinned() || !current || current.timestamp === null) return

    const { data, updateValues } = optionsRef.current
    const { timestamp } = current
    const datumIndex = data[0].indexOf(timestamp as never)
    const { min, max } = chart.scales.x
    if (datumIndex < 0 || min == null || max == null || timestamp < min || timestamp > max) {
      unpin()
      return
    }

    const top = Math.min(current.y - current.plotTop, chart.over.offsetHeight)
    const next = readTooltip(chart, datumIndex, chart.valToPos(timestamp, 'x'), top, optionsRef.current)
    if (next.nearestItemIndex === undefined) {
      unpin()
      return
    }
    // Rescaling must not switch a pinned `nearest` tooltip to another visible series.
    const pinnedChartIndex = current.nearestItemIndex === undefined
      ? -1
      : optionsRef.current.toChartSeriesIndex(current.nearestItemIndex + 1)
    if (chart.series[pinnedChartIndex]?.show && data[(current.nearestItemIndex ?? -1) + 1]?.[datumIndex] != null) {
      next.nearestItemIndex = current.nearestItemIndex
    }

    if (pinnedDataRef.current !== data) {
      pinnedDataRef.current = data
      updateValues(chart, datumIndex)
    }
    const changed = (Object.keys(next) as (keyof TooltipState)[]).some(key => next[key] !== current[key])
    if (changed) show(next)
  }, [show, unpin])

  useEffect(() => {
    if (!options.pinnable) setPinned(false)
  }, [options.pinnable, setPinned])

  const pinned = pinnedState && options.pinnable && tooltip !== null
  useEffect(() => {
    if (!pinned) return
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') unpin() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [pinned, unpin])

  return { tooltip, pinned, unpin, handleCursorMove, handleClick, handleDraw }
}
