import type { AgentRow } from "./model.ts"

/** Host-agnostic destination that opens one session. */
export interface SessionRoute {
  readonly type: "session"
  readonly sessionID: string
}

/** Where clicking a row goes: the subagent's own session, at any nesting depth. */
export function sessionRoute(row: Pick<AgentRow, "sessionId">): SessionRoute {
  return { type: "session", sessionID: row.sessionId }
}
