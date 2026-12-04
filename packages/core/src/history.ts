/** Most History rows the detail dialog renders before summarising the rest. */
export const HISTORY_LIMIT = 30

/** The History rows to render and how many were left out. */
export interface CappedHistory<Row> {
  readonly visible: readonly Row[]
  readonly hidden: number
}

/** Keeps the first `limit` History rows, in their given order, and counts the rest as hidden. */
export function capHistory<Row>(rows: readonly Row[], limit: number = HISTORY_LIMIT): CappedHistory<Row> {
  const max = Math.max(0, Math.floor(limit))
  return { visible: rows.slice(0, max), hidden: Math.max(0, rows.length - max) }
}
