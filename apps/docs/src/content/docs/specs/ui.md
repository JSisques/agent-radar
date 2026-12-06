---
title: User interface
description: Sidebar panel, footer line, detail dialog and command.
---

## Sidebar panel

Appended to the `sidebar.content` slot of the session view.

```text
▼ Agent Radar (3)
explore · read · 1m 12s
explore · grep · 18s
worker · task · 3m 5s
```

- `▼` / `▶` collapses or expands the list. The state is persisted and survives restarts.
- Title: `Agent Radar`, followed by the number of running subagents when there is at least one. Clicking the title opens the detail dialog.
- One line per **running direct child** of the main session: `agent · tool · time`.
- `thinking` replaces the tool while no tool is running.
- Clicking a line opens that subagent's own session.
- Empty state: `No subagents running`.

## Footer line

Appended to the `home.footer` and `prompt.footer` slots, so subagent activity stays visible when the sidebar is closed or narrow.

```text
Subagents: 3 running
```

- N counts every **running** subagent of the current session: direct children and nested subagents at any depth. Finished subagents are not counted.
- The line is hidden when N is 0.
- Rendered in the theme's muted text colour.
- The current session is the one the prompt belongs to. On the home screen, which has no session, it is the last session shown.

## Detail dialog

Opened by clicking the sidebar title, by `/agent-radar`, or from the command palette (`Agent radar`). Large, centered, scrollable; closes with `esc`.

```text
Agent Radar                                              esc

4 agents · 1 running · 3 done
wall 3m 47s · agent time 3m 59s (1.1×)
370.6K tok · $0.45

In progress (1)

● worker (qwen3.8-27b) · task · Implement the login fix
3m 5s · ctx 61% · 310.2K tok · $0.40 (incl. 1 sub)
  ✓ explore (gpt-oss-20b) · done · Find callers of validateToken
  2m 0s · ctx 22% · 140.0K tok · $0.30

History (2)

✗ explore (gpt-oss-20b) · done · Read the session store
12s · ctx 9% · 8.1K tok · $0.01
✓ explore (qwen3.8-27b → gpt-oss-20b) · done · Map the auth module
42s · ctx 18% · 52.3K tok · $0.04
```

### Summary

| Line | Contents |
| --- | --- |
| 1 | Subagents at any depth · running · done |
| 2 | `wall`: time during which at least one direct child was running · `agent time`: sum of the direct children's own time · parallelism `agent ÷ wall` |
| 3 | Tokens and cost of every subagent (root excluded) |

### Sections

- **In progress**: running direct children of the main session.
- **History**: finished direct children of the main session.
- History renders at most 30 rows. When there are more, a muted `N hidden` line follows them, where `N` is the number of rows left out (for example `12 hidden`). With 30 rows or fewer there is no `hidden` line. In progress is not capped.
- Each section shows its total count, hidden History rows included, and an empty-state line (`No subagents running`, `No subagents finished yet`).
- **In progress** rows are ordered by start time.
- **History** rows put failed, interrupted and unknown outcomes first, then succeeded ones; within each group the most recent end time comes first, and rows that end at the same time keep their start order.
- Descendants are nested and indented under their parent, ordered by start time.
- Row line 1: state icon · agent (models used, `a → b` when the session switched) · current tool (or `done`) · session title.
- State icon, on every row including nested ones:

  | Icon | State | Colour |
  | --- | --- | --- |
  | `●` | running | default text |
  | `✓` | finished, `succeeded` | `text.feedback.success` |
  | `✗` | finished, `failed` | `text.feedback.error` |
  | `○` | finished, `interrupted`, missing or unknown outcome | default text |

  When the theme has no feedback colour, the icon uses the default text colour.
- Row line 2: elapsed time · context % · tokens · cost, with `(incl. N sub)` when the totals include descendants.
- Clicking a row, nested rows included, closes the dialog and opens that subagent's own session. Clicking a nested row opens the nested subagent, not its parent.
- Empty dialog: `No subagents launched in this session yet.`

## Text sanitization

Session titles, agent names and tool names come from the host and from models, so they are cleaned before they are rendered in the sidebar panel and the detail dialog:

- Control characters (`U+0000`–`U+001F` and `U+007F`–`U+009F`) are replaced with spaces. This removes newlines, tabs and the `ESC` that starts ANSI escape sequences, so a title cannot move the cursor, clear the screen or change colours.
- Leading and trailing whitespace is trimmed.
- Text longer than its limit is cut and ends in `…`, which counts towards the limit:

  | Text | Maximum length |
  | --- | --- |
  | Agent name | 32 characters |
  | Tool name | 32 characters |
  | Session title | 80 characters |

  Lengths count Unicode code points, so a character is never split in half.
- A title that is empty after cleaning is not shown. A tool name that is empty after cleaning shows `thinking`.
- Model names and numeric fields are not changed.

## Command

| Trigger | Action |
| --- | --- |
| `/agent-radar` | Open the detail dialog for the current session |
| Command palette → `Agent radar` | Same |
| Outside a session | Toast: `Open a session to see its subagents.` |
