import { useEffect, useRef } from 'react'
import type { SeriesConfig, TimeSeriesSyncConfig } from '../types'

interface Change {
  key: string | number
  visible: boolean
}

type Listener = (change: Change) => void
const groups = new Map<string, Set<Listener>>()

/** Sync committed legend changes by input identity, independent of uPlot draw order. */
export function useVisibilitySync(
  sync: TimeSeriesSyncConfig | false,
  series: SeriesConfig[],
  visibility: boolean[],
  request: (index: number, visible: boolean) => void,
) {
  const group = sync && sync.series !== false ? sync.id : undefined
  const pending = useRef<Change | null>(null)
  const receive = useRef<Listener>(() => {})
  useEffect(() => {
    receive.current = ({ key, visible }) => {
      const index = series.findIndex((item, i) => (item.id || i) === key)
      if (index >= 0) request(index, visible)
    }
  }, [series, request])

  const listener = useRef<Listener>(change => receive.current(change))
  useEffect(() => {
    if (group === undefined) return
    const listeners = groups.get(group) ?? new Set<Listener>()
    const current = listener.current
    groups.set(group, listeners)
    listeners.add(current)
    return () => {
      pending.current = null
      listeners.delete(current)
      if (!listeners.size) groups.delete(group)
    }
  }, [group])

  useEffect(() => {
    const change = pending.current
    if (!change || group === undefined) return
    const index = series.findIndex((item, i) => (item.id || i) === change.key)
    if (index < 0) pending.current = null
    if (visibility[index] !== change.visible) return
    pending.current = null
    groups.get(group)?.forEach(send => {
      if (send !== listener.current) send(change)
    })
  }, [group, series, visibility])

  return (index: number) => {
    const visible = !visibility[index]
    if (group !== undefined) pending.current = { key: series[index].id || index, visible }
    request(index, visible)
  }
}
