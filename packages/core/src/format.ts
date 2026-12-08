import type { AgentRow } from "./model.ts"

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

export function formatTokens(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(value)
}

export function formatCost(usd: number | undefined, partial: boolean): string {
  if (usd === undefined) return "—"
  const text = usd > 0 && usd < 0.001 ? "<$0.001" : `$${usd.toFixed(2)}`
  return partial ? `${text} partial` : text
}

export function formatPercent(value: number | undefined): string {
  return value === undefined ? "—" : `${Math.round(value)}%`
}

/** Models in order of use, e.g. `qwen3.8-27b → gpt-oss-20b`; empty when unknown. */
export function formatModels(models: readonly string[]): string {
  return models.join(" → ")
}

/** Ratio of agent time to wall time, e.g. `2.0×`; empty when unknown. */
export function formatParallelism(value: number | undefined): string {
  return value === undefined ? "" : `${value.toFixed(1)}×`
}

type OutcomeView = Pick<AgentRow, "status" | "outcome">

/** State icon of a row: `●` running, `✓` succeeded, `✗` failed, `○` interrupted or unknown. */
export function outcomeIcon(row: OutcomeView): "●" | "✓" | "✗" | "○" {
  if (row.status === "running") return "●"
  if (row.outcome === "succeeded") return "✓"
  if (row.outcome === "failed") return "✗"
  return "○"
}

/** Theme colour of the state icon; `default` means the host's default text colour. */
export function outcomeTone(row: OutcomeView): "success" | "error" | "default" {
  if (row.status === "running") return "default"
  if (row.outcome === "succeeded") return "success"
  if (row.outcome === "failed") return "error"
  return "default"
}

/** Maximum rendered length, in code points, of an agent or tool name. */
export const NAME_MAX_LENGTH = 32

/** Maximum rendered length, in code points, of a session title. */
export const TITLE_MAX_LENGTH = 80

// C0 controls (which include ESC, so ANSI sequences lose their introducer), DEL and C1 controls.
const CONTROL_CHARACTERS = /[\x00-\x1f\x7f-\x9f]/g

/**
 * Makes untrusted text safe to render: control characters become spaces, surrounding
 * whitespace is trimmed, and text longer than `max` code points ends in `…`.
 * Returns an empty string for undefined or blank input.
 */
export function cleanText(value: string | undefined, max: number): string {
  if (!value) return ""
  const chars = Array.from(value.replace(CONTROL_CHARACTERS, " ").trim())
  if (chars.length <= max) return chars.join("")
  return `${chars.slice(0, Math.max(0, max - 1)).join("")}…`
}

/** The single sidebar line for a live subagent: `agent · tool · time`. */
export function sidebarLine(row: Pick<AgentRow, "agent" | "currentTool" | "elapsedMs">): string {
  const tool = cleanText(row.currentTool, NAME_MAX_LENGTH) || "thinking"
  return `${cleanText(row.agent, NAME_MAX_LENGTH)} · ${tool} · ${formatDuration(row.elapsedMs)}`
}
