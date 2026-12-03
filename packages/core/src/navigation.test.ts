import { test } from "node:test"
import assert from "node:assert/strict"
import { openAgentSession, sessionRoute } from "./navigation.ts"
import type { SessionNavigator, SessionRoute } from "./ports.ts"

const recorder = () => {
  const calls: string[] = []
  const routes: SessionRoute[] = []
  const navigator: SessionNavigator = {
    navigate(route) {
      calls.push("navigate")
      routes.push(route)
    },
  }
  return { calls, routes, navigator }
}

test("sessionRoute targets the row's own session", () => {
  assert.deepEqual(sessionRoute({ sessionId: "ses_child" }), { type: "session", sessionID: "ses_child" })
})

test("openAgentSession navigates to the row's session from the sidebar", () => {
  const { calls, routes, navigator } = recorder()
  openAgentSession({ sessionId: "ses_child" }, navigator)
  assert.deepEqual(calls, ["navigate"])
  assert.deepEqual(routes, [{ type: "session", sessionID: "ses_child" }])
})

test("openAgentSession closes the dialog before navigating", () => {
  const { calls, routes, navigator } = recorder()
  openAgentSession({ sessionId: "ses_nested" }, { ...navigator, closeDialog: () => calls.push("closeDialog") })
  assert.deepEqual(calls, ["closeDialog", "navigate"])
  assert.deepEqual(routes, [{ type: "session", sessionID: "ses_nested" }])
})
