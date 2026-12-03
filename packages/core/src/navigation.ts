import type { AgentRow } from "./model.ts"
import type { SessionNavigator, SessionRoute } from "./ports.ts"

/** Route that opens the subagent's own session. */
export const sessionRoute = (row: Pick<AgentRow, "sessionId">): SessionRoute => ({ type: "session", sessionID: row.sessionId })

/**
 * Opens the row's session. When the row lives in a dialog, the dialog is closed first
 * so the session is not hidden behind it.
 */
export const openAgentSession = (row: Pick<AgentRow, "sessionId">, navigator: SessionNavigator): void => {
  navigator.closeDialog?.()
  navigator.navigate(sessionRoute(row))
}
