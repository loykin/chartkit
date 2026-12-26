import { useRef } from 'react'
import { useTooltipPosition } from '../hooks/useTooltipPosition'
import type { ChartTooltipPayload } from '../runtime'

export function DefaultChartTooltip({ items, x, y, formattedXValue, pinned, unpin }: ChartTooltipPayload) {
  const ref = useRef<HTMLDivElement>(null)
  useTooltipPosition(ref, x, y)

  const visibleItems = items.filter(item => item.value != null)
  if (!visibleItems.length) return null

  return (
    <div ref={ref} popover="manual" style={{
      position:      'fixed',
      inset:         '0 auto auto 0',
      margin:        0,
      boxSizing:     'border-box',
      maxWidth:      '100vw',
      maxHeight:     '100vh',
      overflow:      'auto',
      background:    'var(--chartkit-background, #fff)',
      border:        '1px solid var(--chartkit-border, #e2e8f0)',
      borderRadius:  6,
      padding:       '6px 10px',
      fontSize:      12,
      pointerEvents: pinned ? 'auto' : 'none',
      boxShadow:     '0 2px 8px rgba(0,0,0,0.12)',
      whiteSpace:    'nowrap',
      zIndex:        30,
    }}>
      {(formattedXValue || pinned) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, color: 'var(--chartkit-muted-foreground, #737373)' }}>
          {formattedXValue}
          {pinned && unpin && (
            <button
              type="button"
              className="ck-legend-btn"
              aria-label="Unpin tooltip"
              onClick={unpin}
              style={{ marginLeft: 'auto', padding: '0 4px', color: 'inherit' }}
            >
              ×
            </button>
          )}
        </div>
      )}
      {visibleItems.map(item => (
        <div key={item.id ?? item.itemIndex} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
          {item.color && (
            <span style={{
              display: 'inline-block', width: 10, height: 10, borderRadius: 2,
              background: item.color, flexShrink: 0,
            }} />
          )}
          <span style={{ color: 'var(--chartkit-foreground, #111)' }}>{item.label}</span>
          <span style={{ marginLeft: 'auto', color: 'var(--chartkit-muted-foreground, #737373)' }}>
            {item.formattedValue}
          </span>
        </div>
      ))}
    </div>
  )
}
