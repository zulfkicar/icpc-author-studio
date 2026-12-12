# Local setup

## Install locally

Use Git and Python 3.13. Manual authoring works without a provider account,
an API key or a judge server.

For a short hands-on review from the repository root, run
`python -I examples/beacon_ring/check.py`. The [Beacon Ring walkthrough](../examples/beacon_ring/README.md)
opens an isolated working copy and takes it through the real package checks.

On Windows PowerShell, run the following.

```powershell
git clone https://github.com/zulfkicar/icpc-author-studio.git
Set-Location icpc-author-studio
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m author_studio --port 8787
```

On Linux or macOS, run the following.

```sh
git clone https://github.com/zulfkicar/icpc-author-studio.git
cd icpc-author-studio
python3.13 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m author_studio --port 8787
```

Open [Author Studio](http://127.0.0.1:8787/) for the workspace, chat and
[AI settings](http://127.0.0.1:8787/#ai-settings). Choose **Workspace tools**
for file management, changes, history, file-based conversations, MCP access
and runner preferences. [Find a workflow](STUDIO-WORKFLOWS.md)
The default bind address is `127.0.0.1`.
Existing `python server.py` commands and `mcp_server.py` stdio configurations
continue to work through the root launchers.
Use `Ctrl+C` in the terminal to stop the app. For an occupied port, start it
with `--port 8788` and open the matching URL.

## Use the Docker stack

On a local Linux or WSL2 Docker installation with Compose, run from the
checkout directory.

```sh
docker compose up --build -d
docker compose ps
```

Open the same loopback address. Compose includes Isolate and the supporting
executor. Isolate uses a privileged container in this stack. Review the local
trust boundary before enabling it. `docker compose stop` stops the services.
The checkout's local state and saved workspaces are mounted into the app.
[Worker setup and limits](ISOLATE-BACKEND.md) · [Local trust boundaries](../SECURITY.md)

## Author a problem

Use only trusted code and LaTeX on the local server. Studio runs programs on
your machine. Install [the tools for your languages and PDF output](#install-local-tools-as-needed)
before verifying a package. The [start page](images/studio-welcome.png) offers
**Check setup** for command detection and **Open a working copy** for a new
editable Beacon Ring example. The example does not run programs automatically.

1. Enter a problem name and choose **Create workspace**, or use **Open problem**
   to reopen a saved workspace. Start another with **New problem**.
2. Open **Write statement** or **Edit sections**. Write the task, input, output
   and constraints. Choose **Save statement** to save directly or **Apply to draft**
   to inspect the LaTeX first. Edit custom layouts directly in the source.
   **Checklist** opens each step and tracks the saved package. You can work in any order.
3. Open the sample `01.in`, write one real case and save it. Use the tree
   shortcuts or **New file** to add a reference solution, a deliberately wrong
   solution and an input validator. Save each file. The validator reads standard
   input and exits with code 42 on valid data.
4. Add a **Test generator**. It reads a single integer seed on standard input
   and prints one complete input. In **Tests**, choose a first seed and a count
   from 1 to 20. Inspect the previews and save the new cases. Rejected cases and
   existing paths are skipped. You can also write secret inputs by hand.
5. Use **Build expected answers** to run the saved references. Check the answer
   files independently. Under **Tests**, use **Run case** to reproduce a result.
6. In **Verify**, measure the limits, then verify the saved package. Expand a
   wrong solution's failing case to compare outputs and replay it. Open
   `problem.pdf` to inspect the actual statement, including its sample.
7. Use **Export ZIP** to review changes, approve this saved revision, generate
   the archive and download it. For an existing DOMjudge problem, match its
   external ID to the downloaded filename without `.zip`. Verify and review
   again if you edit the files.

## Try the sample

1. Choose **Commands → Open Canal Bookings sample**. The sample creates a separate synthetic problem and package.
2. Choose the endpoint rule in chat. Open the counterexample with **Run this case** and run the saved reference to reproduce the mismatch.
3. Choose **Load sample fix**, inspect the draft, and use **Save & Run** to confirm the repair.
4. Build expected answers, measure limits, and verify the saved package. In **Export ZIP**, review and approve that snapshot before generating the archive.

The sample uses scripted chat and a simulated investigation worker. The
workspace runner, verifier and export use the normal local backend. The browser
walkthrough documents exactly which parts were tested.
[Sample walkthrough record](design/product-experience/RELEASE-4.md)

## Configure live chat

Open **AI settings** from the sidebar or Commands, or select **Configure AI**
in an unconfigured chat. Choose your provider, enter the key, check **Enable
live AI for new chats** and save. Settings apply to new conversations immediately.
Running conversations keep their current model and credentials until restart.
Saving does not send a test message or validate a key with the provider. Provider calls can incur
charges and send selected chat and artifact context to the configured endpoint.

| Provider | Local settings |
| --- | --- |
| OpenRouter | Save its key and model ID. The configured default is `deepseek/deepseek-v4.1-flash`. |
| OpenCode | Save its key and choose Console or Go for the new conversation. These are separate billing routes. |
| OpenAI-compatible | Enter the model ID and key in the standard fields. Enter your compatible endpoint for a service other than OpenAI. |

`AUTHOR_AGENT_ENGINE_LIVE_MODEL=1` or `0` overrides the saved live-chat setting
for that process. `AUTHOR_AGENT_ENGINE_DEMO=1` enables the scripted default when
there is no live override. The built-in sample selects its scripted provider
and simulated worker per conversation. It needs neither switch.

When using Compose, you can instead copy `.env.example` to `.env` locally and
fill in the three OpenAI-compatible fields you need. Keep `.env` and the app's
saved settings local. Compose reads `.env` when creating containers. For a
native run, use AI settings or set environment variables in the shell
that starts the server.

The optional `AUTHOR_AGENT_CONTEXT_WINDOWS` map of model capacities is
a JSON object keyed by the exact model ID. Use a capacity verified for the
configured endpoint. Studio shows unknown capacity when none is recorded.

## Install local tools as needed

- Python runs the sample reference and validator. C/C++ and Java workflows use their configured local compilers or worker.
- TeX builds the statement PDF. Poppler's `pdftocairo` enables the inline first-page preview.
- `clang-format` and Ruff provide editor formatting and linting. Install the project's optional pins or place the tools on `PATH`.

On Debian or Ubuntu, the native toolchain can be installed with
`sudo apt install g++ default-jdk-headless latexmk lmodern texlive-latex-extra poppler-utils`.
On Windows, put your compiler, JDK, TeX distribution and Poppler on `PATH`,
or use the Docker stack from WSL2. Confirm the tools you need in the Workspace
Run and Verify drawers.

Install the editor tools with `python -m pip install --target .author-agent/editor-tools -r requirements-editor.txt`,
using the virtual-environment Python from the install step.

The local worker options and the pinned contest stack are covered in
[Isolate backend](ISOLATE-BACKEND.md) and [Local DOMjudge](DOMJUDGE-LOCAL.md).
Manual **Run saved source** defaults to the local runner. Configure optional
services under **Workspace tools → Preferences**. A remote run sends code and
input to the chosen service. Private saved cases stay local.

| If you see | What to check |
| --- | --- |
| The app opens with no live provider | Create a manual workspace. Only live chat needs a configured provider. |
| Run reports a missing compiler | Install the language toolchain on the server's `PATH`, or use a configured worker for supported runs. |
| The statement PDF is missing | Install the TeX tools and generate it through verification. Poppler enables the inline preview. |
| Export needs verification or review | Verify the saved files, then approve that exact snapshot in the Export ZIP drawer. |

## Data and recovery

| Location | Contents |
| --- | --- |
| `.author-agent/config.json` | Local provider settings and credentials |
| `.author-agent/engine/` | Conversation ledgers, checkpoints and attachments |
| `workspaces/` | Saved package files and package-specific history |
| Browser storage | Local composer and file drafts, layout and navigation state |

`AUTHOR_AGENT_ENGINE_ROOT` and `AUTHOR_AGENT_WORKSPACES_ROOT` can select
separate roots for a disposable instance. Back up the local roots before an
upgrade. Preserve drafts separately when moving to another browser profile.
Git ignores these roots and generated ZIPs by default.

The project has recorded checks on Windows/WSL2 and Linux-based CI.
See the verification index for the scope of each check. [Verification records](README.md#verification-and-roadmap)
