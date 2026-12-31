export function filterHiddenIds(
  entries: readonly { id?: string }[],
  hiddenIds: readonly string[],
): string[] {
  const validIds = new Set(entries.flatMap(item => item.id ? [item.id] : []))
  return [...new Set(hiddenIds)].filter(id => validIds.has(id))
}

export function updateHiddenIds(
  hiddenIds: readonly string[],
  id: string,
  visible: boolean,
): string[] {
  const next = new Set(hiddenIds)
  if (visible) next.delete(id)
  else next.add(id)
  return [...next]
}
