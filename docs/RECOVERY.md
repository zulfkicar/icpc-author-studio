# Manual authoring recovery

12 December 2026 · Local, single-setter workflow

## Assessment before changes

In a clean Chrome profile with live chat disabled, New problem opened an
unconfigured conversation. Workspace → Package let me create Prefix Balance.
The files existed on disk, but the header still said New problem, the editor
was blank, and Open problem sourced its choices from conversations. New file
asked for a package path. The sample creates a working solution and validator
itself, so it bypasses those first-use problems.

The editor, hash-checked saves, runner and snapshot review are useful. The
answer builder reads existing inputs. There was no direct way in Studio to
turn generator output into cases. The verifier treated every non-AC result
as a catch, including missing answers. Its wrong-solution summary lacked a
direct way to reproduce a failing comparison.

## Implementation order and acceptance

1. Start with a named workspace, open the statement and reopen existing
   packages from the picker. Edit task, format and constraints without a key.
2. Offer named file roles with editable paths. Generate real inputs from a
   saved program, validate and inspect them before saving. Keep existing
   cases and local drafts safe.
3. Reuse Run, answer generation, measurement and Verify. A known wrong
   solution must lead to an inspectable input with expected and actual output.
4. Require human review of the current verified files. Download and inspect
   the resulting DOMjudge ZIP and reject stale release attempts.

Use a new problem outside the scheduling sample, a clean storage root, and
real programs throughout. Keep the existing chat investigations optional.
Defer new research tasks, shared review roles and hosting.

## Result

The local workflow passed in Chrome with a new problem called Longest Climb.
Repeating it with all chat API requests blocked also passed. The app saves
ordinary package files. The section form edits the statement source directly.
New files, generated inputs and regular edits use the existing save path.
The answer builder, runner, verifier, review step and ZIP writer remain shared.

The optional sample still uses scripted chat. The independent oracle, witness
reduction and mutation campaigns retain their existing scheduling scope. In a
general problem the setter supplies the trusted reference, validator and wrong
solution. A passing reference run alone cannot establish algorithmic correctness.

Creation and reopening saved workspaces cover the first step. Arbitrary ZIP
import into Studio, a hosted contest, judgehost execution and multi-user review
remain outside this pass. Keep Classic available for settings and existing work.
Avoid duplicating its authoring flow in the main interface.

[Browser, file and import checks](design/verification.md#manual-authoring-recovery)
· [How to use the workspace](SETUP.md#author-a-problem)
