import { useMemo, useState } from 'react'
import { filterHiddenIds, updateHiddenIds } from '../utils/visibility'

/** Only identified entries participate in the controlled API. */
export function useVisibility(
  entries: readonly { id?: string }[],
  hiddenIds?: readonly string[],
  onChange?: (ids: string[]) => void,
) {
  const [internalIds, setInternalIds] = useState<string[]>([])
  const [indexes, setIndexes] = useState(new Set<number>())
  const { ids, visibility } = useMemo(() => {
    const ids = filterHiddenIds(entries, hiddenIds ?? internalIds)
    const hidden = new Set(ids)
    const visibility = entries.map(({ id }, i) => id ? !hidden.has(id) : !indexes.has(i))
    return { ids, visibility }
  }, [entries, hiddenIds, internalIds, indexes])

  function request(index: number, visible: boolean) {
    if (!entries[index] || visibility[index] === visible) return
    const { id } = entries[index]
    if (id) {
      const next = updateHiddenIds(ids, id, visible)
      if (hiddenIds === undefined) setInternalIds(next)
      onChange?.(next)
    } else {
      setIndexes(previous => {
        const next = new Set(previous)
        if (visible) next.delete(index)
        else next.add(index)
        return next
      })
    }
  }

  return { visibility, request }
}
