import { test } from "node:test"
import assert from "node:assert/strict"
import { capHistory, HISTORY_LIMIT } from "./history.ts"

const rows = (count: number) => Array.from({ length: count }, (_, index) => ({ sessionId: `ses_${index}` }))

test("HISTORY_LIMIT defaults to 30", () => {
  assert.equal(HISTORY_LIMIT, 30)
})

test("capHistory with no rows shows nothing and hides nothing", () => {
  assert.deepEqual(capHistory([]), { visible: [], hidden: 0 })
})

test("capHistory with fewer than 30 rows shows them all", () => {
  const input = rows(12)
  assert.deepEqual(capHistory(input), { visible: input, hidden: 0 })
})

test("capHistory with exactly 30 rows shows them all", () => {
  const input = rows(30)
  assert.deepEqual(capHistory(input), { visible: input, hidden: 0 })
})

test("capHistory with more than 30 rows shows the first 30 and counts the rest as hidden", () => {
  const input = rows(47)
  const { visible, hidden } = capHistory(input)
  assert.deepEqual(visible, input.slice(0, 30))
  assert.equal(hidden, 17)
})

test("capHistory honours an explicit limit", () => {
  const input = rows(5)
  assert.deepEqual(capHistory(input, 2), { visible: input.slice(0, 2), hidden: 3 })
})
