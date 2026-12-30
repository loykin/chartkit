import { useCallback, useEffect, useMemo, useRef } from 'react'
import uPlot from 'uplot'
import { useChart, selectionPlugin, withAlpha, makeAxisBorderPlugin, makeAxisSize, makeLineAxisSize, COMPACT_TICK_SIZE, COMPACT_TICK_GAP, resolveAxisStyles, CHART_DEFAULT_LINE_WIDTH, thresholdPlugin, makeAxisRange, pointerEventPlugin } from '../../core'
import type { SeriesConfig, SelectionMode, SelectionResult, TimeSeriesMarker, TimeSeriesRegion, TimeSeriesSyncConfig } from '../types'
import type { AxisConfig, ChartDatumEvent, ChartFormatters, LineStyle, Threshold } from '../../core'
import { stackSeries } from '../utils/stackSeries'
import { resolveSpanGaps } from '../utils/spanGaps'
import { clickPlugin } from '../plugins/clickPlugin'
import { resolveTimeSeriesSync } from '../utils/sync'
import { timeOverlayPlugin } from '../plugins/timeOverlayPlugin'
import { useOverlayHover } from '../hooks/useOverlayHover'
import { resolveTimeSeriesDatumEvent } from '../utils/datumEvent'

interface ChartCanvasProps {
  containerRef:  React.RefObject<HTMLDivElement | null>
  data:          uPlot.AlignedData
  series:        SeriesConfig[]
  visibility:    readonly boolean[]
  height:        number | 'fill'
  selectionMode: SelectionMode
  yUnit?:        string
  yUnitDisplay?: 'label' | 'tick'
  yMin?:         number
  yMax?:         number
  xShowDate?:    boolean
  locale?:       string
  sync?:         false | TimeSeriesSyncConfig
  gridStyle?:    LineStyle | false
  axisStyle?:    AxisConfig | false
  timeRange?:    [number, number]
  barStack?:     boolean
  yUnit2?:       string
  y2Min?:        number
  y2Max?:        number
  thresholds?:   Threshold[]
  markers?:      readonly TimeSeriesMarker[]
  regions?:      readonly TimeSeriesRegion[]
  formatters:     ChartFormatters
  onSelect?:     (result: SelectionResult) => void
  onReady?:      (chart: uPlot) => void
  onCursorMove?: (chart: uPlot, idx: number | null) => void
  onPlotClick?:  (chart: uPlot, left: number, top: number) => void
  onDraw?:       (chart: uPlot) => void
  onSeriesVisibilityChange?: (index: number, visible: boolean) => void
  onMarkerClick?: (marker: TimeSeriesMarker) => void
  onRegionClick?: (region: TimeSeriesRegion) => void
  onMarkerHover?: (marker: TimeSeriesMarker | null) => void
  onRegionHover?: (region: TimeSeriesRegion | null) => void
  onDatumClick?: (event: ChartDatumEvent<number>) => void
  onDatumHover?: (event: ChartDatumEvent<number> | null) => void
}

export function ChartCanvas({
  containerRef,
  data,
  series,
  visibility,
  height,
  selectionMode,
  yUnit,
  yUnitDisplay = 'label',
  yMin,
  yMax,
  xShowDate = true,
  locale,
  sync = false,
  gridStyle,
  axisStyle,
  timeRange,
  barStack = false,
  yUnit2,
  y2Min,
  y2Max,
  thresholds,
  markers,
  regions,
  formatters,
  onSelect,
  onReady,
  onCursorMove,
  onPlotClick,
  onDraw,
  onSeriesVisibilityChange,
  onMarkerClick,
  onRegionClick,
  onMarkerHover,
  onRegionHover,
  onDatumClick,
  onDatumHover,
}: ChartCanvasProps) {
  const formattersRef = useRef(formatters)
  formattersRef.current = formatters
  const onSeriesVisibilityChangeRef = useRef(onSeriesVisibilityChange)
  onSeriesVisibilityChangeRef.current = onSeriesVisibilityChange
  const hasSeriesVisibilityHandler = onSeriesVisibilityChange !== undefined
  const onMarkerClickRef = useRef(onMarkerClick)
  const onRegionClickRef = useRef(onRegionClick)
  onMarkerClickRef.current = onMarkerClick
  onRegionClickRef.current = onRegionClick
  const handleOverlayHover = useOverlayHover({ markers, regions, onMarkerHover, onRegionHover })
  const onDatumClickRef = useRef(onDatumClick)
  const onDatumHoverRef = useRef(onDatumHover)
  onDatumClickRef.current = onDatumClick
  onDatumHoverRef.current = onDatumHover
  const hasDatumClickHandler = onDatumClick !== undefined
  const hasDatumHoverHandler = onDatumHover !== undefined
  const syncId = sync === false ? undefined : sync.id
  const syncSeries = sync === false ? undefined : sync.series

  const getOptions = useCallback((): uPlot.Options => {
    const { mutedFgColor, axisColor, resolvedGrid, resolvedTicks, axisLineStyle } =
      resolveAxisStyles(gridStyle, axisStyle)

    // Bar stacking: draw in reverse order (background → foreground)
    const isBarStack    = barStack && series.some(s => s.type === 'bars')
    const orderedSeries = isBarStack ? [...series].reverse() : series

    const uSeries: uPlot.Series[] = [
      {},  // x (timestamps)
      ...orderedSeries.map((s) => {
        const type     = s.type ?? 'line'
        const isArea   = type === 'area'
        const isBars   = type === 'bars'
        const isPoints = type === 'points'
        const opacity  = s.fillOpacity ?? (isArea ? 0.15 : 1)

        let fill: uPlot.Series['fill']
        if (isArea || isBars) {
          if (isArea && s.fillGradient) {
            fill = (u: uPlot) => {
              const { ctx, bbox } = u
              const grad = ctx.createLinearGradient(0, bbox.top, 0, bbox.top + bbox.height)
              grad.addColorStop(0, withAlpha(s.color, opacity))
              grad.addColorStop(1, withAlpha(s.color, 0))
              return grad
            }
          } else {
            fill = withAlpha(s.color, opacity)
          }
        }

        return {
          label:  s.label,
          scale:  s.yAxis === 'right' ? 'y2' : 'y',
          stroke: isPoints ? undefined : s.color,
          width:  (isPoints || isBars) ? 0 : (s.width ?? 1.5),
          fill,
          dash:   s.dash,
          ...(!isBars && !isPoints && resolveSpanGaps(s.spanGaps)),
          show:   true,
          points: isBars
            ? { show: false }
            : {
                show:  isPoints || (s.pointShow ?? false),
                fill:  s.color,
                size:  s.pointSize ?? (isPoints ? 6 : 4),
                width: 0,
              },
          paths: isBars
            ? (uPlot.paths.bars?.({ size: [s.barWidth ?? 0.6, 100] }))
            : undefined,
        }
      }),
    ]

    const hasRightAxis = series.some(s => s.yAxis === 'right')

    const hasBars = (axis: 'left' | 'right') =>
      series.some(s => s.type === 'bars' && (s.yAxis ?? 'left') === axis)

    const scales: uPlot.Scales = {
      x:  timeRange ? { min: timeRange[0], max: timeRange[1] } : {},
      y:  { range: makeAxisRange({ min: yMin, max: yMax, includeZero: hasBars('left') }) },
      ...(hasRightAxis ? { y2: { range: makeAxisRange({ min: y2Min, max: y2Max, includeZero: hasBars('right') }) } } : {}),
    }

    const yInTickMode = yUnitDisplay === 'tick' && !!yUnit
    const yAxisValues: uPlot.Axis['values'] = (_u, vals) => vals.map((v) => {
      if (v == null) return ''
      if (formattersRef.current.value) {
        return formattersRef.current.value(v, {
          chartType: 'timeseries', purpose: 'axis', axis: 'y', unit: yUnit,
        })
      }
      if (yInTickMode) {
          const n = Math.abs(v) >= 1000
            ? v.toLocaleString(undefined, { maximumFractionDigits: 0 })
            : Number.isInteger(v) ? String(v) : v.toPrecision(3)
          return `${n}\u202f${yUnit}`
      }
      return v
    })

    const y2InTickMode = yUnitDisplay === 'tick' && !!yUnit2
    const y2AxisValues: uPlot.Axis['values'] = (_u, vals) => vals.map((v) => {
      if (v == null) return ''
      if (formattersRef.current.value) {
        return formattersRef.current.value(v, {
          chartType: 'timeseries', purpose: 'axis', axis: 'y2', unit: yUnit2,
        })
      }
      if (y2InTickMode) {
          const n = Math.abs(v) >= 1000
            ? v.toLocaleString(undefined, { maximumFractionDigits: 0 })
            : Number.isInteger(v) ? String(v) : v.toPrecision(3)
          return `${n}\u202f${yUnit2}`
      }
      return v
    })

    // X-axis time formatter.
    // xShowDate=true → shows date on a second line when the date changes.
    // locale controls toLocaleDateString (undefined = browser default).
    const xAxisValues: uPlot.Axis['values'] = (_u, vals) => {
      let lastDay = -1
      return vals.map((ts) => {
        if (ts == null) return null
        if (formattersRef.current.time) {
          return formattersRef.current.time(ts, {
            chartType: 'timeseries', purpose: 'axis', axis: 'x', locale,
          })
        }
        const d   = new Date(ts * 1000)
        const hh  = String(d.getHours()).padStart(2, '0')
        const mm  = String(d.getMinutes()).padStart(2, '0')
        const time = `${hh}:${mm}`

        if (!xShowDate) return time

        const day = d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate()
        if (day !== lastDay) {
          lastDay = day
          const date = d.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
          return `${time}\n${date}`
        }
        return time
      })
    }

    const axes: uPlot.Axis[] = [
      {
        space:  60,
        size:   makeLineAxisSize(),
        gap:    COMPACT_TICK_GAP,
        stroke: mutedFgColor,
        values: xAxisValues,
        ticks:  { ...resolvedTicks, size: COMPACT_TICK_SIZE },
        grid:   resolvedGrid,
      },
      {
        scale:     'y',
        side:      3,  // left
        size:      makeAxisSize(yInTickMode ? 50 : 54),
        labelSize: 16,
        label:     yInTickMode ? undefined : yUnit,
        values:    yAxisValues,
        stroke:    mutedFgColor,
        ticks:     resolvedTicks,
        grid:      resolvedGrid,
      },
      ...(hasRightAxis ? [{
        scale:     'y2',
        side:      1,  // right
        size:      makeAxisSize(y2InTickMode ? 50 : 54),
        labelSize: 16,
        label:     y2InTickMode ? undefined : yUnit2,
        values:    y2AxisValues,
        stroke:    mutedFgColor,
        ticks:     resolvedTicks,
        grid:      { show: false } as uPlot.Axis.Grid,  // avoid double grid lines
      }] : []),
    ]

    return {
      width:     300,  // overridden by ResizeObserver in useChart
      height:    height === 'fill' ? 300 : height,  // placeholder; ResizeObserver overrides when fill
      drawOrder: ['axes', 'series'] as uPlot.DrawOrderKey[],
      // Only the top is fixed: half a tick label, so the plot keeps the rest.
      padding:   [8, null, null, null],
      legend:    { show: false },
      cursor:    {
        drag: { x: false, y: false },
        sync: resolveTimeSeriesSync(
          syncId === undefined ? false : { id: syncId, series: syncSeries },
        ),
      },
      series: uSeries,
      scales,
      axes,
      plugins: [
        makeAxisBorderPlugin(axisLineStyle, axisColor, CHART_DEFAULT_LINE_WIDTH),
        ...(thresholds?.length ? [thresholdPlugin(thresholds)] : []),
        ...((markers?.length || regions?.length) ? [timeOverlayPlugin({
          markers,
          regions,
          onMarkerClick: marker => onMarkerClickRef.current?.(marker),
          onRegionClick: region => onRegionClickRef.current?.(region),
          onHover: handleOverlayHover,
        })] : []),
        ...((hasDatumClickHandler || hasDatumHoverHandler) ? [pointerEventPlugin({
          resolve: (chart, event) => resolveTimeSeriesDatumEvent(chart, event, {
            data,
            series,
            toInputSeriesIndex: chartIndex => isBarStack ? series.length - chartIndex : chartIndex - 1,
            stacked: isBarStack,
          }),
          onClick: event => onDatumClickRef.current?.(event),
          onHover: event => onDatumHoverRef.current?.(event),
        })] : []),
        selectionPlugin({ mode: selectionMode, onSelect }),
        ...(onPlotClick ? [clickPlugin(onPlotClick)] : []),
        ...(onDraw ? [{ hooks: { draw: [onDraw] } }] : []),
        ...(onCursorMove
          ? [{
              hooks: {
                setCursor: [(chart: uPlot) => {
                  onCursorMove(chart, chart.cursor.idx ?? null)
                }],
              },
            }]
          : []),
        ...(hasSeriesVisibilityHandler
          ? [{
              hooks: {
                setSeries: [(chart: uPlot, index: number | null) => {
                  if (index == null || index === 0) return
                  const inputIndex = isBarStack ? series.length - index + 1 : index
                  onSeriesVisibilityChangeRef.current?.(inputIndex, chart.series[index]?.show !== false)
                }],
              },
            }]
          : []),
      ],
    }
  }, [data, series, height, selectionMode, yUnit, yUnitDisplay, xShowDate, locale, syncId, syncSeries, yMin, yMax, yUnit2, y2Min, y2Max, gridStyle, axisStyle, timeRange, barStack, thresholds, markers, regions, handleOverlayHover, onSelect, onCursorMove, onPlotClick, onDraw, hasSeriesVisibilityHandler, hasDatumClickHandler, hasDatumHoverHandler])

  const isStacked = barStack && data.length >= 3 && series.some(s => s.type === 'bars')
  const visibilityKey = isStacked ? visibility.map(Number).join('') : ''
  const resolvedData = useMemo<uPlot.AlignedData>(
    () => isStacked ? stackSeries(data, [...visibilityKey].map(flag => flag === '1')) : data,
    [data, isStacked, visibilityKey],
  )

  const chartRef = useChart({ containerRef, getOptions, data: resolvedData, fillParent: height === 'fill', preserveXRange: true, onReady })

  useEffect(() => {
    chartRef.current?.redraw(true, true)
  }, [chartRef, formatters])

  return null
}
