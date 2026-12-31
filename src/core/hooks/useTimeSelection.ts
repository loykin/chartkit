import { useCallback, useMemo, useRef } from 'react'
import type { SelectionResult } from '../types'

type Range = [number, number]

/** Only a change in the bounds affects plot options. Callbacks are runtime inputs. */
export function useTimeSelection(
  timeRange?: Range,
  onSelect?: (selection: { timeRange?: Range, yRange?: Range }) => void,
  onTimeRangeChange?: (range: Range) => void,
) {
  const callbacks = useRef({ onSelect, onTimeRangeChange })
  callbacks.current = { onSelect, onTimeRangeChange }
  const handleSelect = useCallback(({ xRange, yRange }: SelectionResult) => {
    if (xRange) callbacks.current.onTimeRangeChange?.(xRange)
    callbacks.current.onSelect?.({ timeRange: xRange, yRange })
  }, [])

  const [min, max] = timeRange ?? []
  const range = useMemo<Range | undefined>(
    () => min == null || max == null ? undefined : [min, max],
    [min, max],
  )
  return { range, handleSelect }
}
