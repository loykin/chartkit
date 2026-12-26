import { useCallback, useEffect, useRef } from 'react'
import type { TimeOverlayTarget } from '../plugins/timeOverlayPlugin'
import type { TimeSeriesMarker, TimeSeriesRegion } from '../types'

interface OverlayHoverOptions {
  markers?: readonly TimeSeriesMarker[]
  regions?: readonly TimeSeriesRegion[]
  onMarkerHover?: (marker: TimeSeriesMarker | null) => void
  onRegionHover?: (region: TimeSeriesRegion | null) => void
}

const idOf = (target: TimeOverlayTarget | null, kind: TimeOverlayTarget['kind']) =>
  target?.kind === kind ? target.overlay.id : undefined

/**
 * Turn pointer moves into enter/leave notifications. The state lives outside the
 * plugin so that re-creating the chart does not repeat or lose a notification.
 */
export function useOverlayHover(options: OverlayHoverOptions) {
  const optionsRef = useRef(options)
  optionsRef.current = options
  const hoveredRef = useRef<TimeOverlayTarget | null>(null)

  const handleHover = useCallback((next: TimeOverlayTarget | null) => {
    const previous = hoveredRef.current
    hoveredRef.current = next
    const { onMarkerHover, onRegionHover } = optionsRef.current
    if (idOf(previous, 'marker') !== idOf(next, 'marker')) {
      onMarkerHover?.(next?.kind === 'marker' ? next.overlay : null)
    }
    if (idOf(previous, 'region') !== idOf(next, 'region')) {
      onRegionHover?.(next?.kind === 'region' ? next.overlay : null)
    }
  }, [])

  // An overlay can be removed while the pointer is still on it.
  const { markers, regions } = options
  useEffect(() => {
    const hovered = hoveredRef.current
    if (!hovered) return
    const overlays = hovered.kind === 'marker' ? markers : regions
    if (!overlays?.some(overlay => overlay.id === hovered.overlay.id)) handleHover(null)
  }, [markers, regions, handleHover])

  return handleHover
}
