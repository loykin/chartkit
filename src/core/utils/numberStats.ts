/** One pass, including typed arrays, without spreading samples into function arguments. */
export function numberStats(values: ArrayLike<number | null | undefined>) {
  let min = Infinity, max = -Infinity, total = 0, count = 0
  let last: number | null = null
  for (let i = 0; i < values.length; i++) {
    const value = values[i]
    if (value == null || !Number.isFinite(value)) continue
    if (value < min) min = value
    if (value > max) max = value
    total += value
    count++
    last = value
  }
  return { min, max, total, count, last }
}
