import { test } from "node:test"
import assert from "node:assert/strict"
import {
  cleanText,
  formatCost,
  formatDuration,
  formatModels,
  formatParallelism,
  formatTokens,
  NAME_MAX_LENGTH,
  outcomeIcon,
  outcomeTone,
  sidebarLine,
} from "./format.ts"
import type { SessionOutcome } from "./model.ts"

test("formatDuration uses seconds, then minutes, then hours", () => {
  assert.equal(formatDuration(900), "0s")
  assert.equal(formatDuration(42_000), "42s")
  assert.equal(formatDuration(72_000), "1m 12s")
  assert.equal(formatDuration(3_723_000), "1h 2m")
})

test("formatTokens abbreviates thousands and millions", () => {
  assert.equal(formatTokens(812), "812")
  assert.equal(formatTokens(139_400), "139.4K")
  assert.equal(formatTokens(3_700_000), "3.70M")
})

test("formatCost shows unknown, tiny and partial costs explicitly", () => {
  assert.equal(formatCost(undefined, false), "—")
  assert.equal(formatCost(0.0004, false), "<$0.001")
  assert.equal(formatCost(0.4, false), "$0.40")
  assert.equal(formatCost(0.4, true), "$0.40 partial")
})

test("sidebarLine renders agent · tool · time", () => {
  assert.equal(sidebarLine({ agent: "explore", currentTool: "read", elapsedMs: 72_000 }), "explore · read · 1m 12s")
})

test("sidebarLine says thinking when no tool is running", () => {
  assert.equal(sidebarLine({ agent: "worker", currentTool: undefined, elapsedMs: 5_000 }), "worker · thinking · 5s")
})

test("formatModels shows the models in order of use, or nothing when unknown", () => {
  assert.equal(formatModels([]), "")
  assert.equal(formatModels(["qwen3.8-27b"]), "qwen3.8-27b")
  assert.equal(formatModels(["qwen3.8-27b", "gpt-oss-20b"]), "qwen3.8-27b → gpt-oss-20b")
})

test("parallelism formats with one decimal and a multiplication sign", () => {
  assert.equal(formatParallelism(2), "2.0×")
  assert.equal(formatParallelism(undefined), "")
})

test("outcomeIcon shows running rows as ● whatever their last outcome", () => {
  assert.equal(outcomeIcon({ status: "running" }), "●")
  assert.equal(outcomeIcon({ status: "running", outcome: "failed" }), "●")
})

test("outcomeIcon maps each finished outcome to its icon", () => {
  assert.equal(outcomeIcon({ status: "idle", outcome: "succeeded" }), "✓")
  assert.equal(outcomeIcon({ status: "idle", outcome: "failed" }), "✗")
  assert.equal(outcomeIcon({ status: "idle", outcome: "interrupted" }), "○")
})

test("outcomeIcon shows a missing or unknown outcome as ○", () => {
  assert.equal(outcomeIcon({ status: "idle" }), "○")
  assert.equal(outcomeIcon({ status: "idle", outcome: "cancelled" as SessionOutcome }), "○")
})

test("outcomeTone colours succeeded as success, failed as error and everything else as default", () => {
  assert.equal(outcomeTone({ status: "idle", outcome: "succeeded" }), "success")
  assert.equal(outcomeTone({ status: "idle", outcome: "failed" }), "error")
  assert.equal(outcomeTone({ status: "idle", outcome: "interrupted" }), "default")
  assert.equal(outcomeTone({ status: "idle" }), "default")
  assert.equal(outcomeTone({ status: "running", outcome: "failed" }), "default")
})

test("cleanText replaces control characters with spaces", () => {
  assert.equal(cleanText("fix\nthe\tbug\x00now", 80), "fix the bug now")
  assert.equal(cleanText("a\x7fb\x85c\x9fd", 80), "a b c d")
})

test("cleanText neutralises ANSI escape sequences", () => {
  const cleaned = cleanText("\x1b[31mred\x1b[0m title", 80)
  assert.doesNotMatch(cleaned, /[\x00-\x1f\x7f-\x9f]/)
  assert.equal(cleaned, "[31mred [0m title")
})

test("cleanText returns an empty string for empty, blank or undefined input", () => {
  assert.equal(cleanText(undefined, 80), "")
  assert.equal(cleanText("", 80), "")
  assert.equal(cleanText("\n\r\x1b", 80), "")
})

test("cleanText keeps text at the limit and truncates beyond it with an ellipsis", () => {
  assert.equal(cleanText("abcde", 5), "abcde")
  assert.equal(cleanText("abcdef", 5), "abcd…")
  assert.equal(cleanText("abcdef", 5).length, 5)
})

test("cleanText counts code points, so it never splits a surrogate pair", () => {
  assert.equal(cleanText("😀😀😀😀😀😀", 3), "😀😀…")
})

test("sidebarLine sanitizes and truncates the agent and tool names", () => {
  const long = "x".repeat(NAME_MAX_LENGTH + 10)
  const line = sidebarLine({ agent: "ex\x1b[2Jplore", currentTool: long, elapsedMs: 1_000 })
  assert.equal(line, `ex [2Jplore · ${"x".repeat(NAME_MAX_LENGTH - 1)}… · 1s`)
})

test("sidebarLine says thinking when the tool name is blank after cleaning", () => {
  assert.equal(sidebarLine({ agent: "worker", currentTool: "\n", elapsedMs: 5_000 }), "worker · thinking · 5s")
})
