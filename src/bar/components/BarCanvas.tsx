import { useCallback, useEffect, useMemo, useRef } from 'react'
import uPlot from 'uplot'
import {
  useChart, resolveAxisStyles, makeAxisBorderPlugin, makeAxisSize,
  CHART_DEFAULT_LINE_WIDTH, formatNum, pointerEventPlugin, resolveAxisRange,
} from '../../core'
import type { AxisConfig, ChartDatumEvent, ChartFormatters, LineStyle } from '../../core'
import { barPlugin } from '../utils/barPlugin'
import { resolveBarSegments } from '../utils/barSegments'
import { resolveBarDatumEvent } from '../utils/datumEvent'
import type { BarSeriesConfig } from '../types'

interface BarCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  categories:  string[]
  series:      BarSeriesConfig[]
  orientation: 'vertical' | 'horizontal'
  stacked:     boolean
  height:      number | 'fill'
  xUnit?:      string
  yUnit?:      string
  yMin?:       number
  yMax?:       number
  gridStyle?:  LineStyle | false
  axisStyle?:  AxisConfig | false
  formatters:  ChartFormatters
  onDatumClick?: (event: ChartDatumEvent<string>) => void
  onDatumHover?: (event: ChartDatumEvent<string> | null) => void
}

export function BarCanvas({
  containerRef,
  categories,
  series,
  orientation,
  stacked,
  height,
  xUnit,
  yUnit,
  yMin,
  yMax,
  gridStyle,
  axisStyle,
  formatters,
  onDatumClick,
  onDatumHover,
}: BarCanvasProps) {
  const n = categories.length
  const formattersRef = useRef(formatters)
  formattersRef.current = formatters
  const onDatumClickRef = useRef(onDatumClick)
  const onDatumHoverRef = useRef(onDatumHover)
  onDatumClickRef.current = onDatumClick
  onDatumHoverRef.current = onDatumHover
  const hasDatumEvents = onDatumClick !== undefined || onDatumHover !== undefined

  const segments = useMemo(() => resolveBarSegments(series, n, stacked), [series, n, stacked])
  const [valMin, valMax] = useMemo(() => {
    let lo = 0, hi = 0
    for (const segment of segments.flat()) {
      if (segment) { lo = Math.min(lo, segment[1]); hi = Math.max(hi, segment[1]) }
    }
    return resolveAxisRange(lo, hi, { min: yMin, max: yMax, includeZero: true })
  }, [segments, yMin, yMax])

  const getOptions = useCallback((): uPlot.Options => {
    const { mutedFgColor, axisColor, resolvedGrid, resolvedTicks, axisLineStyle } =
      resolveAxisStyles(gridStyle, axisStyle)

    // Vertical: x = categories, y = values
    // Horizontal: x = values, y = categories (swap axes)
    const isH = orientation === 'horizontal'

    const scales: uPlot.Scales = isH
      ? {
          x: { time: false, auto: false, range: [valMin, valMax] as [number, number] },
          y: { time: false, auto: false, range: [-0.5, n - 0.5] as [number, number] },
        }
      : {
          x: { time: false, auto: false, range: [-0.5, n - 0.5] as [number, number] },
          y: { range: [valMin, valMax] as [number, number] },
        }

    const catAxis: uPlot.Axis = {
      space:  isH ? 20 : 40,
      size:   isH ? makeAxisSize(80) : 40,
      stroke: mutedFgColor,
      ticks:  { ...resolvedTicks, show: false },
      grid:   { show: false },
      splits: () => categories.map((_, i) => i),
      values: (_u, ticks) => ticks.map(t => {
        const label = categories[Math.round(t)] ?? ''
        return formattersRef.current.label?.(label, {
          chartType: 'bar', purpose: 'axis', axis: isH ? 'y' : 'x',
        }) ?? label
      }),
    }

    const valAxis: uPlot.Axis = {
      size:   isH ? 40 : makeAxisSize(54),
      stroke: mutedFgColor,
      ticks:  resolvedTicks,
      grid:   resolvedGrid,
      values: (_u, values) => values.map(value => {
        if (value == null) return ''
        const unit = isH ? xUnit : yUnit
        return formattersRef.current.value?.(value, {
          chartType: 'bar', purpose: 'axis', axis: isH ? 'x' : 'y', unit,
        }) ?? formatNum(value, unit)
      }),
    }

    return {
      width:  300,
      height: height === 'fill' ? 300 : height,
      legend: { show: false },
      cursor: { drag: { x: false, y: false }, points: { show: false } },
      scales,
      axes:   isH
        ? [valAxis, catAxis]    // x=values (bottom), y=categories (left)
        : [catAxis, valAxis],   // x=categories (bottom), y=values (left)
      series: [
        {},
        { paths: () => null, points: { show: false } },
      ],
      plugins: [
        barPlugin(series, segments, n, orientation, stacked),
        makeAxisBorderPlugin(axisLineStyle, axisColor, CHART_DEFAULT_LINE_WIDTH),
        ...(hasDatumEvents ? [pointerEventPlugin({
          resolve: (chart, event) => resolveBarDatumEvent(chart, event, categories, series, segments, orientation, stacked),
          onClick: event => onDatumClickRef.current?.(event),
          onHover: event => onDatumHoverRef.current?.(event),
        })] : []),
      ],
    }
  }, [categories, series, segments, orientation, stacked, height, xUnit, yUnit, gridStyle, axisStyle, valMin, valMax, n, hasDatumEvents])

  // Dummy data: x indices + one zero series (plugin draws everything)
  const data = useMemo<uPlot.AlignedData>(() => {
    const xs = categories.map((_, i) => i)
    return [xs, xs.map(() => 0)]
  }, [categories])

  const chartRef = useChart({ containerRef, getOptions, data, fillParent: height === 'fill' })
  useEffect(() => { chartRef.current?.redraw(true, true) }, [chartRef, formatters])

  return null
}
