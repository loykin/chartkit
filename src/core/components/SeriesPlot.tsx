import type { ChartFormatters } from '../runtime'
import type { LegendPosition } from '../types'
import { legendBoxStyle } from '../utils/legendLayout'

export function LegendSwatch({ color }: { color: string }) {
  return (
    <span
      style={{
        display:         'inline-block',
        flexShrink:      0,
        borderRadius:    2,
        width:           10,
        height:          10,
        backgroundColor: color,
      }}
    />
  )
}

interface LegendSeries {
  id?: string
  color: string
  label: string
}

interface SeriesPlotProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  height: number | 'fill'
  chartType: 'bar' | 'scatter'
  series: readonly LegendSeries[]
  children: React.ReactNode
  position: LegendPosition
  formatters: ChartFormatters
}

export function SeriesPlot({ containerRef, height, chartType, series, position, formatters, children }: SeriesPlotProps) {
  const side = position === 'left' || position === 'right'
  const fill = height === 'fill'
  const visible = position !== 'none' && series.length > 0
  return (
    <div style={{
      position: 'relative', width: '100%', minWidth: 0, height: fill ? '100%' : undefined,
      display: visible ? 'flex' : undefined, flexDirection: side ? 'row' : 'column',
    }}>
      {children}
      <div ref={containerRef} style={visible
        ? { minWidth: 0, minHeight: 0, flex: side || fill ? '1 1 0' : undefined }
        : { width: '100%', height: fill ? '100%' : undefined }} />
      {visible && (
        <ul style={{
          ...legendBoxStyle(side ? 'side' : 'stacked', height),
          order: position === 'left' || position === 'top' ? -1 : 1,
          display: 'flex', flexDirection: side ? 'column' : 'row', flexWrap: side ? 'nowrap' : 'wrap',
          margin: 0, padding: 4, gap: '4px 16px', listStyle: 'none', fontSize: '0.75rem',
          color: 'var(--chartkit-foreground, #0a0a0a)', boxSizing: 'border-box',
        }}>
          {series.map(({ id, color, label }, index) => (
            <li key={id == null ? `index:${index}` : `id:${id}`} style={{ display: 'flex', alignItems: 'center', gap: 6, overflowWrap: 'anywhere' }}>
              <LegendSwatch color={color} />
              {formatters.label?.(label, { chartType, purpose: 'legend', seriesId: id, seriesLabel: label }) ?? label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
