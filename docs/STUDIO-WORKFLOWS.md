# One workspace for problem setters

Audit and implementation record · 12 December 2026

Start at [Author Studio](http://127.0.0.1:8787/). The editor, chat and package
share the current problem. **Workspace tools** is in the sidebar. On a narrow
screen use **Tools** or search **Commands** with Alt+K. No Studio action needs
the older interface. Its original route is preserved for old installations
and regression checks.

## What the rework had missed

I compared the two rendered interfaces, file and chat actions, API routes,
stored settings and the documented authoring journey. The original Studio
recovery covered a blank problem through ZIP export. Provider setup moved
later. The remaining gaps included real operations, misleading disabled
controls, settings ignored by the server and state that followed a browser tab
instead of the problem.

| Task | Where it lives in Studio | What changed |
| --- | --- | --- |
| Create and label | New problem → Problem details | Optional idea, author and label populate the real problem. Opening an idea in chat stages it for review. |
| Reopen a problem | Open problem, recent list, Copy local link | Saved folders and conversations are searchable. Manual links include the workspace and a file identifier. Links work only on the same installation. |
| Write, inspect and organize files | Tree, New file, Manage | Create folders, reload saved files, move, rename and confirm deletion. An affected draft blocks a destructive action. Monaco retains tabs and shows cursor position. |
| Review a single edit | Workspace tools → Changes | Inspect before and after side by side or together, select hunks, revert the latest edit or confirm a batch. A newer save stops stale changes. |
| Release | Verify → Export ZIP | Package checks, groups, limits and report details remain available. Review of the current verified revision is separate from editing a diff. The chat handoff opens those same release controls. |
| Discuss saved work | Chat → Attach files | Read and edit the excerpts in the composer before sending. Each excerpt is limited to 4,000 characters, up to eight files. Answers and private cases are excluded. Linking associates a conversation with the workspace and does not attach the whole directory. |
| Continue prior file-based conversations | Workspace tools → File assistant | Existing chat files stay in place. Find, create, rename and manage chats. Choose Author, Debug or Review, type @ for context, inspect the plan and tool results, answer questions and approve or reject proposed actions. |
| Recover work | Workspace tools → History | Save a file snapshot or inspect per-chat snapshots and checkpoints. Opening a checkpoint copies it to a new chat. Restoring files replaces the current saved directory after confirmation. Save a snapshot first. |
| Run solutions | Run → Runner | Local is the default. Optional Judge0 and Isolate use the configured server address. Private saved cases are local only. Remote runs transmit code and input. Only use trusted services. |
| Compare runs | Run → Run all samples, Run history | Sample results open individual cases. Recent runs are bounded browser previews, with up to ten entries per problem and conversation. Use Verify for the full checker. |
| Provider setup | AI settings | Chat and File assistant draw on the same credentials. The latter needs a provider that supports tool calls. |
| Runner and assistant settings | Workspace tools → Preferences | Configure runner addresses and tokens, write approval, context, timeouts, limits, costs, fallback and key removal. Server overrides take precedence. |
| Control read access | Workspace tools → MCP access | View grants, edit root paths, test allowed tools and inspect results. New manual workspaces start with access off. Existing grants are retained. MCP reports expose summary data, with full diagnostics inside Studio. |
| Find status and help | Overview, Quick guide and Commands | View the current problem, latest package result, running job and recent notices. The guide replaces the older interface tour. |
| Investigate correctness | Chat → Activity, evidence cards | Independent scheduling checks, witness reduction and mutation matrices retain their existing scope. Use Run and Verify for general problem files. |

## Boundaries worth knowing

- Chat and File assistant use different saved histories. Chat develops ideas and
  investigations. File assistant uses workspace tools on saved files. Both are
  accessible in the same interface. There was no transcript migration.
- Browser drafts are local to that browser. Snapshot archives cover saved
  files. The existing retention policy keeps the latest 20 per conversation.
- Manual verification remains independent of the chat service. Disabling AI
  does not disable authoring. The scripted sample stays separately labelled.
- The normal authoring flow needs neither an external runner nor a live
  provider. No external account or judge server was contacted in this pass.

See [the verification record](design/verification.md) for the browser and
backend checks and [the setup guide](SETUP.md) for prerequisites.
