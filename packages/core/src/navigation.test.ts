import { test } from "node:test"
import assert from "node:assert/strict"
import { sessionRoute } from "./navigation.ts"

test("sessionRoute targets the row's own session", () => {
  assert.deepEqual(sessionRoute({ sessionId: "ses_child" }), { type: "session", sessionID: "ses_child" })
})

test("sessionRoute targets a nested row's session, not its parent's", () => {
  const parent = { sessionId: "ses_parent", children: [{ sessionId: "ses_grandchild" }] }
  assert.deepEqual(sessionRoute(parent.children[0]!), { type: "session", sessionID: "ses_grandchild" })
})
