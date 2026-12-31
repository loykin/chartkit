/** Create one accumulator per value axis. Opposite signs never cancel each other. */
export function signedStack(length: number) {
  const positive = new Float64Array(length)
  const negative = new Float64Array(length)
  return (index: number, value: number) => {
    const totals = value < 0 ? negative : positive
    const start = totals[index]
    totals[index] += value
    return start
  }
}
