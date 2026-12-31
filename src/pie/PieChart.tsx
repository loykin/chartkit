import { ChartEmpty, ChartError, ChartLoader, legendBoxStyle, useChartFormatters, useChartKitDefaults } from '../core'
import { PieCanvas } from './components/PieCanvas'
import type { PieChartProps, PieSliceConfig } from './types'
import { formatNum } from '../core'
import { useVisibility } from '../core/hooks/useVisibility'
import { normalizePieValue, sumPieValues } from './utils/values'

export function PieChart({
  slices,
  height         = 300,
  innerRadius    = 0,
  labelType      = 'percent',
  labelPosition  = 'inside',
  centerLabel,
  legendPosition = 'right',
  unit,
  formatters: formatterOverrides,
  renderTooltip,
  tooltip        = true,
  hiddenSliceIds,
  onHiddenSliceIdsChange,
  onSliceClick,
  onSliceHover,
  onLegendItemClick,
  renderLegend,
  isLoading,
  error,
  renderEmpty,
  renderLoading,
  renderError,
}: PieChartProps) {
  const formatters = useChartFormatters(formatterOverrides)
  const { renderTooltip: renderDefaultTooltip } = useChartKitDefaults()
  const { visibility, request } = useVisibility(slices, hiddenSliceIds, onHiddenSliceIdsChange)
  const visibleEntries = slices
    .map((slice, index) => ({ slice, index }))
    .filter(({ index }) => visibility[index])
  const visibleSlices = visibleEntries.map(entry => entry.slice)
  const visibleTotal = sumPieValues(visibleSlices)
  const legendItems = slices.map((slice, index) => ({
    slice,
    sliceIndex: index,
    percentage: visibility[index] && visibleTotal > 0
      ? (normalizePieValue(slice.value) / visibleTotal) * 100
      : 0,
    visible: visibility[index],
  }))

  const toggleSlice = (slice: PieSliceConfig, index: number) => {
    const hidden = visibility[index]
    onLegendItemClick?.({ slice, sliceIndex: index, hidden })
    request(index, !hidden)
  }

  if (error) return <ChartError message={error.message} height={height === 'fill' ? undefined : height}>{renderError?.(error)}</ChartError>

  if (!slices.length && !isLoading) {
    return <ChartEmpty height={height}>{renderEmpty?.()}</ChartEmpty>
  }

  const customLegend = renderLegend
    ? renderLegend(legendItems, index => {
        const slice = slices[index]
        if (slice) toggleSlice(slice, index)
      })
    : null

  const legend = !renderLegend && legendPosition !== 'none' && (
    <div style={{
      ...legendBoxStyle(legendPosition === 'right' ? 'side' : 'stacked', height),
      display:        'flex',
      flexDirection:  legendPosition === 'right' ? 'column' : 'row',
      flexWrap:       legendPosition === 'right' ? 'nowrap' : 'wrap',
      gap:            '6px 12px',
      padding:        legendPosition === 'right' ? '4px 0' : '8px 0 0',
      fontSize:       12,
      alignSelf:      'center',
      minWidth:       legendPosition === 'right' ? 120 : undefined,
    }}>
      {slices.map((s, index) => (
        <button
          key={s.id ?? `${s.label}-${index}`}
          type="button"
          className="ck-legend-btn"
          aria-pressed={visibility[index]}
          onClick={() => toggleSlice(s, index)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6, minWidth: 0,
            opacity: visibility[index] ? 1 : 0.35,
            padding: '2px 4px',
          }}
        >
          <span style={{
            display:      'inline-block',
            width:        10,
            height:       10,
            borderRadius: 2,
            background:   s.color,
            flexShrink:   0,
          }} />
          <span style={{
            color:        'var(--chartkit-foreground, #111)',
            overflow:     'hidden',
            textOverflow: 'ellipsis',
            whiteSpace:   'nowrap',
          }}>
            {formatters.label?.(s.label, {
              chartType: 'pie', purpose: 'legend', seriesLabel: s.label,
            }) ?? s.label}
          </span>
          <span style={{ color: 'var(--chartkit-muted-foreground, #737373)', marginLeft: 'auto', paddingLeft: 8, flexShrink: 0 }}>
            {visibility[index] && visibleTotal > 0
              ? formatters.percentage?.((normalizePieValue(s.value) / visibleTotal) * 100, {
                  chartType: 'pie', purpose: 'legend', seriesLabel: s.label, unit: '%',
                }) ?? `${((normalizePieValue(s.value) / visibleTotal) * 100).toFixed(1)}%`
              : '—'}
          </span>
          {unit && (
            <span style={{ color: 'var(--chartkit-muted-foreground, #737373)', flexShrink: 0 }}>
              {formatters.value?.(s.value, {
                chartType: 'pie', purpose: 'legend', seriesLabel: s.label, unit,
              }) ?? formatNum(s.value, unit)}
            </span>
          )}
        </button>
      ))}
    </div>
  )

  return (
    <div style={{
      position:      'relative',
      display:       'flex',
      flexDirection: legendPosition === 'right' ? 'row' : 'column',
      gap:           legendPosition === 'right' ? 16 : 0,
      width:         '100%',
      minWidth:      0,
      height:        height === 'fill' ? '100%' : undefined,
    }}>
      {isLoading && <ChartLoader>{renderLoading?.()}</ChartLoader>}

      <div style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        <PieCanvas
          slices={visibleSlices}
          sliceIndices={visibleEntries.map(entry => entry.index)}
          height={height}
          innerRadius={innerRadius}
          labelType={labelType}
          labelPosition={labelPosition}
          centerLabel={centerLabel}
          unit={unit}
          formatters={formatters}
          renderTooltip={renderTooltip}
          renderDefaultTooltip={renderDefaultTooltip}
          tooltipEnabled={tooltip}
          onSliceClick={onSliceClick}
          onSliceHover={onSliceHover}
        />
      </div>

      {customLegend}
      {legend}
    </div>
  )
}
