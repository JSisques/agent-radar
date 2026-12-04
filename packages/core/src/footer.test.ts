import { test } from "node:test"
import assert from "node:assert/strict"
import { buildMonitor } from "./aggregate.ts"
import { footerLine } from "./footer.ts"
import type { SessionSnapshot } from "./model.ts"

const session = (overrides: Partial<SessionSnapshot> & Pick<SessionSnapshot, "id">): SessionSnapshot => ({
  agent: "explore",
  status: "idle",
  startedAt: 0,
  tokens: { input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0 },
  costUsd: 0,
  ...overrides,
})

test("footer counts running direct subagents", () => {
  const state = buildMonitor("root", [
    session({ id: "root", status: "running" }),
    session({ id: "a", parentId: "root", status: "running" }),
    session({ id: "b", parentId: "root", status: "running" }),
  ], 0)

  assert.equal(footerLine(state), "Subagents: 2 running")
})

test("footer counts running nested subagents too", () => {
  const state = buildMonitor("root", [
    session({ id: "root", status: "running" }),
    session({ id: "a", parentId: "root", status: "running" }),
    session({ id: "a1", parentId: "a", status: "running" }),
    session({ id: "a1x", parentId: "a1", status: "running" }),
  ], 0)

  assert.equal(footerLine(state), "Subagents: 3 running")
})

test("footer excludes finished subagents at any depth", () => {
  const state = buildMonitor("root", [
    session({ id: "root", status: "running" }),
    session({ id: "a", parentId: "root", status: "running" }),
    session({ id: "a1", parentId: "a", status: "idle", endedAt: 1 }),
    session({ id: "b", parentId: "root", status: "idle", endedAt: 1 }),
  ], 0)

  assert.equal(footerLine(state), "Subagents: 1 running")
})

test("footer is hidden when no subagent runs", () => {
  const finished = buildMonitor("root", [
    session({ id: "root", status: "running" }),
    session({ id: "a", parentId: "root", status: "idle", endedAt: 1 }),
  ], 0)
  const empty = buildMonitor("root", [session({ id: "root", status: "running" })], 0)

  assert.equal(footerLine(finished), undefined)
  assert.equal(footerLine(empty), undefined)
})
