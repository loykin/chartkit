import { useCallback, useRef } from 'react'
import type uPlot from 'uplot'
import { ChartEmpty, ChartError, ChartLoader, DefaultChartTooltip, legendBoxStyle, useChartFormatters, useChartKitDefaults } from '../core'
import { ChartCanvas } from './components/ChartCanvas'
import { ChartLegend } from './components/ChartLegend'
import { useLegendState } from './hooks/useLegendState'
import { useTooltipState } from './hooks/useTooltipState'
import type { SelectionResult, TimeSeriesChartProps } from './types'
import { applyTooltipPolicy } from './utils/tooltipSelection'

export function TimeSeriesChart({
  data,
  series,
  height         = 300,
  legendPosition = 'bottom',
  legendFormat   = 'list',
  legendColumns,
  yUnit,
  yUnitDisplay,
  yMin,
  yMax,
  yUnit2,
  y2Min,
  y2Max,
  xShowDate,
  locale,
  sync = false,
  hiddenSeriesIds,
  onHiddenSeriesIdsChange,
  onDatumClick,
  onDatumHover,
  formatters: formatterOverrides,
  gridStyle,
  axisStyle,
  barStack,
  thresholds,
  markers,
  regions,
  onMarkerClick,
  onRegionClick,
  onMarkerHover,
  onRegionHover,
  renderLegend,
  renderTooltip,
  tooltip        = true,
  selectTooltipItems,
  selectionMode  = 'x',
  onSelect,
  timeRange,
  onTimeRangeChange,
  isLoading,
  error,
  renderEmpty,
  renderLoading,
  renderError,
}: TimeSeriesChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const formatters = useChartFormatters(formatterOverrides)
  const { renderTooltip: renderDefaultTooltip } = useChartKitDefaults()
  const { items, setChart, setSeriesVisibility, toggle, updateValues } = useLegendState(series, data, {
    hiddenSeriesIds,
    onHiddenSeriesIdsChange,
  })

  // Stable ref so renderTooltip changes never recreate the chart
  const renderTooltipRef = useRef(renderTooltip)
  renderTooltipRef.current = renderTooltip

  const hasStackedBars = !!barStack && series.some(item => item.type === 'bars')
  const toChartSeriesIndex = useCallback(
    (index: number) => hasStackedBars ? series.length - index + 1 : index,
    [hasStackedBars, series.length],
  )

  const handleReady = useCallback((chart: uPlot) => {
    setChart(chart, toChartSeriesIndex)
  }, [setChart, toChartSeriesIndex])

  const tooltipPolicy = typeof tooltip === 'object' ? tooltip : {}
  const pinnable = tooltipPolicy.pinnable ?? false
  const {
    tooltip: tooltipPayload, pinned, unpin, handleCursorMove, handleClick, handleDraw,
  } = useTooltipState({
    data, pinnable, stacked: hasStackedBars, toChartSeriesIndex, updateValues,
  })

  // Bridge generic SelectionResult → time-series API
  const handleSelect = useCallback((result: SelectionResult) => {
    if (result.xRange) onTimeRangeChange?.(result.xRange)
    onSelect?.({ timeRange: result.xRange, yRange: result.yRange })
  }, [onSelect, onTimeRangeChange])

  if (error) return <ChartError message={error.message} height={height === 'fill' ? undefined : height}>{renderError?.(error)}</ChartError>
  if (!(data[0]?.length) && !isLoading) return <ChartEmpty height={height}>{renderEmpty?.()}</ChartEmpty>

  // Custom renderer takes priority over built-in legend
  const customLegend = renderLegend ? renderLegend(items) : null
  const showLegend   = !renderLegend && legendPosition !== 'none' && series.length > 0
  const isVertical   = legendPosition === 'left' || legendPosition === 'right'

  const legend = showLegend ? (
    <div style={legendBoxStyle(isVertical ? 'side' : 'stacked', height)}>
      <ChartLegend
        items={items}
        position={legendPosition}
        format={legendFormat}
        columns={legendColumns}
        onToggle={toggle}
        formatters={formatters}
      />
    </div>
  ) : null

  const visibleTooltipItems = items.filter(item => item.visible)
  const tooltipCursor = tooltipPayload && {
    datumIndex: tooltipPayload.datumIndex,
    timestamp: tooltipPayload.timestamp,
    x: tooltipPayload.x,
    y: tooltipPayload.y,
    nearestItem: visibleTooltipItems.find(item => item.index - 1 === tooltipPayload.nearestItemIndex),
  }
  const selectedTooltipItems = tooltipPayload && tooltipCursor
    ? selectTooltipItems
      ? applyTooltipPolicy(
          selectTooltipItems(Object.freeze([...visibleTooltipItems]), tooltipCursor),
          { maxItems: tooltipPolicy.maxItems },
        )
      : applyTooltipPolicy(visibleTooltipItems, tooltipPolicy, tooltipPayload.nearestItemIndex)
    : []

  return (
    <div
      style={{
        position:      'relative',
        width:         '100%',
        minWidth:      0,
        display:       'flex',
        flexDirection: isVertical ? 'row' : 'column',
        alignItems:    height === 'fill' ? 'stretch' : (isVertical ? 'flex-start' : 'stretch'),
        gap:           isVertical ? 8 : 4,
        height:        height === 'fill' ? '100%' : undefined,
      }}
    >
      {/* custom legend — rendered above canvas by default */}
      {customLegend}

      {/* top / left — renders before the canvas */}
      {(legendPosition === 'top' || legendPosition === 'left') && legend}

      {/* Chart canvas */}
      <div style={{ position: 'relative', minWidth: 0, minHeight: 0, flex: 1 }}>
        {isLoading && <ChartLoader>{renderLoading?.()}</ChartLoader>}
        <div ref={containerRef} style={{ width: '100%', height: height === 'fill' ? '100%' : undefined }} />
        {/* Custom tooltip overlay — rendered inside position:relative wrapper */}
        {tooltip !== false && tooltipPayload && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30, overflow: 'visible' }}>
            {pinned && (
              <div style={{
                position: 'absolute', left: tooltipPayload.x, top: tooltipPayload.plotTop,
                height: tooltipPayload.plotHeight,
                borderLeft: '1px dashed var(--chartkit-muted-foreground, #737373)',
              }} />
            )}
            {/* Zero-height wrapper: enables pointer events on the tooltip without covering the plot */}
            <div style={{ pointerEvents: pinned ? 'auto' : 'none' }}>
              {renderTooltipRef.current
                ? renderTooltipRef.current({
                    items: selectedTooltipItems,
                    timestamp: tooltipPayload.timestamp,
                    datumIndex: tooltipPayload.datumIndex,
                    x: tooltipPayload.x,
                    y: tooltipPayload.y,
                    pinned,
                    unpin,
                  })
                : (() => {
                    const timestamp = tooltipPayload.timestamp
                    const payload = {
                      chartType: 'timeseries' as const,
                      x: tooltipPayload.x,
                      y: tooltipPayload.y,
                      xValue: timestamp,
                      formattedXValue: timestamp == null
                        ? undefined
                        : formatters.time?.(timestamp, {
                            chartType: 'timeseries', purpose: 'tooltip', axis: 'x', locale,
                          }) ?? new Date(timestamp * 1000).toLocaleString(locale),
                      datumIndex: tooltipPayload.datumIndex,
                      pinned,
                      unpin,
                      items: selectedTooltipItems.map(item => ({
                        id: item.id,
                        itemIndex: item.index - 1,
                        label: formatters.label?.(item.label, {
                          chartType: 'timeseries', purpose: 'tooltip', seriesLabel: item.label,
                        }) ?? item.label,
                        color: item.color,
                        value: item.value,
                        formattedValue: item.value == null
                          ? '—'
                          : formatters.value?.(item.value, {
                              chartType: 'timeseries', purpose: 'tooltip',
                              seriesLabel: item.label, unit: item.unit,
                            }) ?? `${item.value.toLocaleString()}${item.unit ? `\u202f${item.unit}` : ''}`,
                      })),
                    }
                    return renderDefaultTooltip
                      ? renderDefaultTooltip(payload)
                      : <DefaultChartTooltip {...payload} />
                  })()}
            </div>
          </div>
        )}

        <ChartCanvas
          containerRef={containerRef}
          data={data}
          series={series}
          visibility={items.map(item => item.visible)}
          height={height}
          selectionMode={selectionMode}
          yUnit={yUnit}
          yUnitDisplay={yUnitDisplay}
          yMin={yMin}
          yMax={yMax}
          yUnit2={yUnit2}
          y2Min={y2Min}
          y2Max={y2Max}
          xShowDate={xShowDate}
          locale={locale}
          sync={sync}
          gridStyle={gridStyle}
          axisStyle={axisStyle}
          barStack={barStack}
          thresholds={thresholds}
          markers={markers}
          regions={regions}
          formatters={formatters}
          timeRange={timeRange}
          onSelect={handleSelect}
          onReady={handleReady}
          onCursorMove={handleCursorMove}
          onPlotClick={pinnable ? handleClick : undefined}
          onDraw={pinnable ? handleDraw : undefined}
          onSeriesVisibilityChange={setSeriesVisibility}
          onMarkerClick={onMarkerClick}
          onRegionClick={onRegionClick}
          onMarkerHover={onMarkerHover}
          onRegionHover={onRegionHover}
          onDatumClick={onDatumClick}
          onDatumHover={onDatumHover}
        />
      </div>

      {/* bottom / right — renders after the canvas */}
      {(legendPosition === 'bottom' || legendPosition === 'right') && legend}
    </div>
  )
}
