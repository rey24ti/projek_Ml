export const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0)

export function quantile(sorted, q) {
  // sama dengan pandas/numpy (interpolasi linear)
  if (!sorted.length) return NaN
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function boxStats(values) {
  const s = [...values].sort((a, b) => a - b)
  if (!s.length) return null
  const q1 = quantile(s, 0.25)
  const med = quantile(s, 0.5)
  const q3 = quantile(s, 0.75)
  const iqr = q3 - q1
  const loFence = q1 - 1.5 * iqr
  const hiFence = q3 + 1.5 * iqr
  const inside = s.filter((v) => v >= loFence && v <= hiFence)
  return {
    min: inside[0],
    q1,
    med,
    q3,
    max: inside[inside.length - 1],
    outliers: s.filter((v) => v < loFence || v > hiFence),
    n: s.length,
    mean: mean(s),
  }
}

export function pearson(x, y) {
  const mx = mean(x)
  const my = mean(y)
  let num = 0
  let dx = 0
  let dy = 0
  for (let i = 0; i < x.length; i++) {
    num += (x[i] - mx) * (y[i] - my)
    dx += (x[i] - mx) ** 2
    dy += (y[i] - my) ** 2
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0
}

export const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`
export const fmt = (v, d = 2) => Number(v).toFixed(d)
export const fmtInt = (v) => Math.round(v).toLocaleString('id-ID')
