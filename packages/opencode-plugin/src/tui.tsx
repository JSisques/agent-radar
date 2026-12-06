import { Plugin } from "@opencode/plugin/tui"
import { createEffect, createMemo, createSignal, For, Show, type Accessor } from "solid-js"
import {
  buildMonitor,
  capHistory,
  cleanText,
  footerLine,
  formatCost,
  formatDuration,
  formatModels,
  formatParallelism,
  formatPercent,
  formatTokens,
  NAME_MAX_LENGTH,
  outcomeIcon,
  outcomeTone,
  sessionRoute,
  sidebarLine,
  TITLE_MAX_LENGTH,
  type AgentRow,
  type MonitorState,
  type MonitorSummary,
} from "@agent-radar/core"
import { OpenCodeSessionSource } from "./adapter.ts"

const TICK_MS = 1000

const totalTokens = (row: Pick<AgentRow, "tokens">) =>
  row.tokens.input + row.tokens.output + row.tokens.reasoning + row.tokens.cacheRead + row.tokens.cacheWrite

export default Plugin.define({
  id: "agent-radar.tui",
  setup(context) {
    const source = new OpenCodeSessionSource(context.data)
    const [now, setNow] = createSignal(Date.now())
    const [version, setVersion] = createSignal(0)

    // Persisted, so the sidebar stays collapsed across restarts like OpenCode's own sections.
    const [sidebar, updateSidebar] = context.storage.store("agent-radar.sidebar", { initial: { collapsed: false } })
    const toggleSidebar = () => {
      void updateSidebar((draft) => {
        draft.collapsed = !draft.collapsed
      })
    }

    const unsubscribe = source.subscribe(() => setVersion((value) => value + 1))
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)

    const computeMonitor = (sessionID: string): MonitorState => {
      version()
      const rootId = context.data.session.root(sessionID)
      return buildMonitor(rootId, source.snapshot(rootId), now())
    }

    const monitorFor = (sessionID: string): Accessor<MonitorState> => createMemo(() => computeMonitor(sessionID))

    const muted = () => context.theme.text.muted
    const base = () => context.theme.text.base
    // Feedback colours may be missing from older themes; fall back to the default text colour.
    const toneColor = (row: AgentRow) => {
      const tone = outcomeTone(row)
      if (tone === "default") return base()
      return context.theme.text.feedback?.[tone] ?? base()
    }

    const openSession = (row: AgentRow) => context.ui.router.navigate(sessionRoute(row))

    // Close the dialog first so the opened session is not hidden behind it.
    const openSessionFromDialog = (row: AgentRow) => {
      context.ui.dialog.clear()
      openSession(row)
    }

    const DetailRow = (props: { row: AgentRow; depth: number }) => {
      // Titles are model-generated: sanitize them like agent and tool names before rendering.
      const title = () => cleanText(props.row.title, TITLE_MAX_LENGTH)
      return (
        <box flexDirection="column" paddingLeft={props.depth * 2}>
          {/* Only the row's own lines are clickable, so clicking a nested row never also opens its parent. */}
          <box flexDirection="column" onMouseUp={() => openSessionFromDialog(props.row)}>
            <text fg={base()}>
              <span style={{ fg: toneColor(props.row) }}>{outcomeIcon(props.row)}</span> {cleanText(props.row.agent, NAME_MAX_LENGTH)}
              {props.row.models.length > 0 ? ` (${formatModels(props.row.models)})` : ""} ·{" "}
              {props.row.status === "running" ? cleanText(props.row.currentTool, NAME_MAX_LENGTH) || "thinking" : "done"}
              {title() ? ` · ${title()}` : ""}
            </text>
            <text fg={muted()}>
              {formatDuration(props.row.elapsedMs)} · ctx {formatPercent(props.row.contextPercent)} · {formatTokens(totalTokens(props.row))} tok ·{" "}
              {formatCost(props.row.costUsd, props.row.costPartial)}
              {props.row.descendantCount > 0 ? ` (incl. ${props.row.descendantCount} sub)` : ""}
            </text>
          </box>
          <For each={props.row.children}>{(child) => <DetailRow row={child} depth={props.depth + 1} />}</For>
        </box>
      )
    }

    const Summary = (props: { summary: MonitorSummary }) => (
      <box flexDirection="column">
        <text fg={base()}>
          {props.summary.agents} agents · {props.summary.running} running · {props.summary.done} done
        </text>
        <text fg={muted()}>
          wall {formatDuration(props.summary.wallMs)} · agent time {formatDuration(props.summary.agentMs)}
          {props.summary.parallelism === undefined ? "" : ` (${formatParallelism(props.summary.parallelism)})`}
        </text>
        <text fg={muted()}>
          {formatTokens(totalTokens(props.summary))} tok · {formatCost(props.summary.costUsd, props.summary.costPartial)}
        </text>
      </box>
    )

    // `capped` limits the rendered rows; the header still counts every row, hidden ones included.
    const Section = (props: { title: string; rows: readonly AgentRow[]; empty: string; capped?: boolean }) => {
      const shown = createMemo(() => (props.capped ? capHistory(props.rows) : { visible: props.rows, hidden: 0 }))
      return (
        <box flexDirection="column" gap={1}>
          <text fg={base()}>
            <b>{props.title}</b> ({props.rows.length})
          </text>
          <Show when={props.rows.length > 0} fallback={<text fg={muted()}>{props.empty}</text>}>
            <For each={shown().visible}>{(row) => <DetailRow row={row} depth={0} />}</For>
            <Show when={shown().hidden > 0}>
              <text fg={muted()}>{shown().hidden} hidden</text>
            </Show>
          </Show>
        </box>
      )
    }

    const openDetail = (sessionID: string) => {
      const state = monitorFor(sessionID)
      context.ui.dialog.show(() => (
        <box flexDirection="column" paddingLeft={2} paddingRight={2} paddingBottom={1} gap={1}>
          <box flexDirection="row" justifyContent="space-between">
            <text fg={base()}>
              <b>Agent Radar</b>
            </text>
            <text fg={muted()} onMouseUp={() => context.ui.dialog.clear()}>
              esc
            </text>
          </box>
          <Show when={state().history.length > 0} fallback={<text fg={muted()}>No subagents launched in this session yet.</text>}>
            <Summary summary={state().summary} />
            <scrollbox maxHeight={30} scrollbarOptions={{ visible: false }}>
              <box flexDirection="column" gap={1}>
                <Section title="In progress" rows={state().live} empty="No subagents running" />
                <Section title="History" rows={state().finished} empty="No subagents finished yet" capped />
              </box>
            </scrollbox>
          </Show>
        </box>
      ))
      context.ui.dialog.set({ size: "large", centered: true })
    }

    context.keymap.layer(() => ({
      commands: [
        {
          id: "agent-radar.open",
          title: "Agent radar",
          description: "Show every subagent of the current session",
          palette: true,
          slash: { name: "agent-radar" },
          run: () => {
            const route = context.ui.router.current()
            if (route.type !== "session") {
              context.ui.toast.show({ message: "Open a session to see its subagents.", variant: "info" })
              return
            }
            openDetail(route.sessionID)
          },
        },
      ],
    }))

    const removeSlot = context.ui.slot({
      append: "sidebar.content",
      render: (input) => {
        const state = monitorFor(input.sessionID)
        return (
          <box flexDirection="column" marginTop={1} flexShrink={0}>
            <box flexDirection="row" gap={1}>
              <text fg={muted()} onMouseUp={toggleSidebar}>
                {sidebar.collapsed ? "▶" : "▼"}
              </text>
              <text fg={base()} onMouseUp={() => openDetail(input.sessionID)}>
                <b>Agent Radar</b>
                {state().live.length > 0 ? ` (${state().live.length})` : ""}
              </text>
            </box>
            <Show when={!sidebar.collapsed}>
              <Show when={state().live.length > 0} fallback={<text fg={muted()}>No subagents running</text>}>
                <For each={state().live}>{(row) => (
                  <text fg={muted()} onMouseUp={() => openSession(row)}>
                    {sidebarLine(row)}
                  </text>
                )}</For>
              </Show>
            </Show>
          </box>
        )
      },
    })

    // The home screen has no session of its own: its footer follows the last session shown in a slot.
    const [lastSessionID, setLastSessionID] = createSignal<string | undefined>()
    const trackSession = (sessionID: Accessor<string | undefined>) =>
      createEffect(() => {
        const id = sessionID()
        if (id) setLastSessionID(id)
      })

    const FooterLine = (props: { sessionID: string | undefined }) => {
      const line = createMemo(() => {
        const sessionID = props.sessionID
        return sessionID ? footerLine(computeMonitor(sessionID)) : undefined
      })
      return (
        <Show when={line()}>
          {(text) => <text fg={muted()}>{text()}</text>}
        </Show>
      )
    }

    const removeHomeFooter = context.ui.slot({
      append: "home.footer",
      render: () => <FooterLine sessionID={lastSessionID()} />,
    })

    const removePromptFooter = context.ui.slot({
      append: "prompt.footer",
      render: (input) => {
        trackSession(() => input.sessionID)
        return <FooterLine sessionID={input.sessionID ?? lastSessionID()} />
      },
    })

    return () => {
      clearInterval(timer)
      unsubscribe()
      removeSlot()
      removeHomeFooter()
      removePromptFooter()
    }
  },
})
