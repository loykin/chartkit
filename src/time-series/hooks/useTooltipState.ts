import { useCallback, useEffect, useRef, useState } from 'react'
import { clearTimeCursor, timestampIndex } from '../../core/utils/timeCursor'
import type { SeriesLayout } from '../utils/stackSeries'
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
  layout: SeriesLayout
}

function readTooltip(
  chart: uPlot,
  datumIndex: number,
  left: number,
  top: number,
  { data, layout }: TooltipStateOptions,
): TooltipState {
  const { toInputSeriesIndex, isStacked } = layout
  const nearestChartIndex = findNearestChartSeries(
    chart, datumIndex, top, { data, toInputSeriesIndex, isStacked },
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
    setPinned(willPin)
    show(next)
  }, [setPinned, show])

  /** Keep a pinned tooltip on its timestamp after data, range, or size changes. */
  const handleDraw = useCallback((chart: uPlot) => {
    const current = tooltipRef.current
    if (!isPinned() || !current || current.timestamp === null) return

    const { data } = optionsRef.current
    const { timestamp } = current
    const datumIndex = timestampIndex(data[0], timestamp, current.datumIndex)
    const release = () => {
      // A pending uPlot cursor refresh must not reopen an expired pin as a new hover.
      clearTimeCursor(chart)
      unpin()
    }
    const { min, max } = chart.scales.x
    if (datumIndex < 0 || min == null || max == null || timestamp < min || timestamp > max) {
      release()
      return
    }

    const top = Math.min(current.y - current.plotTop, chart.over.offsetHeight)
    const next = readTooltip(chart, datumIndex, chart.valToPos(timestamp, 'x'), top, optionsRef.current)
    if (next.nearestItemIndex === undefined) {
      release()
      return
    }
    // Rescaling must not switch a pinned `nearest` tooltip to another visible series.
    const pinnedChartIndex = current.nearestItemIndex === undefined
      ? -1
      : optionsRef.current.layout.toChartSeriesIndex(current.nearestItemIndex)
    if (chart.series[pinnedChartIndex]?.show && data[(current.nearestItemIndex ?? -1) + 1]?.[datumIndex] != null) {
      next.nearestItemIndex = current.nearestItemIndex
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
