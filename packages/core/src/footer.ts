import type { MonitorState } from "./model.ts"

/**
 * The footer line: `Subagents: N running`, where N counts running subagents at any depth.
 * Undefined when none is running, so the footer shows nothing.
 */
export function footerLine(state: Pick<MonitorState, "summary">): string | undefined {
  const running = state.summary.running
  return running > 0 ? `Subagents: ${running} running` : undefined
}
