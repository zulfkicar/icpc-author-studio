# Beacon Ring

How can a wrong solution pass the sample? Put the first and last beacons next to each other.

Each character describes one beacon in clockwise order. A `1` is lit and a `0` is dark. Find the longest consecutive stretch of lit beacons without counting a beacon twice. [Full statement](package/problem_statement/problem.en.tex)

```text
Input       Expected    Straight-line solution
3           2           1
101
```

Starting on the last beacon, walk to the first, then stop at the dark one. A single left-to-right scan resets at the middle zero and never joins the ends. Every ring of one or two beacons gives the same result under both interpretations, so this is a shortest witness.

## Check the example in a terminal

Run commands from the repository root. The first check uses only the Python 3.13 standard library.

```sh
python -I examples/beacon_ring/check.py
```

The [checker](check.py) runs the [generator](package/generators/beacons.py), [validator](package/input_validators/validate.py) and both programs as subprocesses. It checks malformed inputs, including a length mismatch and an extra line. It then uses a separate method to compare the reference with every possible clockwise start on all 510 nonempty binary strings of lengths 1 through 8.

To replay the witness directly, run each command and paste the two input lines `3` and `101` when it waits for input.

```sh
python examples/beacon_ring/package/submissions/wrong_answer/line.py
python examples/beacon_ring/package/submissions/accepted/ring.py
```

## Why the reference works

The [reference](package/submissions/accepted/ring.py) scans two copies of the string. After each character, the running count equals the length of the lit suffix of the scanned prefix. A zero resets the count. A one extends it by one.

Every legal run starts somewhere in the first copy and fits within the doubled string. Conversely, any lit substring of length at most `n` corresponds to distinct beacons in clockwise order. A longer substring implies the entire ring is lit, so the answer is capped at `n`. The scan takes linear time and uses linear space for the doubled string.

The [wrong solution](package/submissions/wrong_answer/line.py) scans only one copy. Leave this submission in the wrong-answer folder during verification. Studio uses it to evaluate the tests.

## Verify and export in Studio

For an ordinary editable copy, choose **New problem → Open a working copy** in Studio. Each click creates a separate problem. The example starts with the incorrect program open and five seeds selected, ready for inspection.

For an isolated run after [local installation](../../docs/SETUP.md), use the command below. Full verification requires a working LaTeX installation with the packages used by the [statement class](../../templates/icpcproblem.cls).

```sh
python -m examples.beacon_ring --port 8787
```

Open [the example workspace](http://127.0.0.1:8787/#workspace=beacon-ring). The [launcher](__main__.py) makes a fresh editable copy in an ignored `tmp/beacon-ring-*/` folder, prints its path and starts the regular loopback server. Live chat is off. The source example stays unchanged. Each launch uses a separate directory. Stop the server with Ctrl+C.

1. Open **line.py** and choose **Tests**. Use **First seed** 1 and **Cases** 5. Choose **Generate tests**, inspect the previews and save all five.
2. Choose **Build expected answers** and confirm the six outputs. The independent checker below verifies the reference-generated answers.
3. Choose **Verify → Measure limits → Measure saved package**. Return to verification and select **Verify saved package**. The correct program passes six inputs. The wrong one fails on seeds 2 and 5.
4. Expand the failing case for `seed-2.in`. Choose **Replay failing case → Run saved source**. Compare the output with the saved answer.
5. Choose **Export ZIP → Review package changes**. Inspect the files, approve the saved snapshot, generate the ZIP and download it. A later file edit requires verification and approval again.

| Input source | Lights | Expected | Wrong program |
| --- | --- | ---: | ---: |
| [Sample](package/data/sample/01.in) | `00111010` | 3 | 3 |
| Seed 1 | `11111` | 5 | 5 |
| Seed 2 | `101` | 2 | 1 |
| Seed 3 | `0` | 0 | 0 |
| Seed 4 | `1` | 1 | 1 |
| Seed 5 | `11000111` | 5 | 3 |

![Real replay of seed 2 showing the mismatched output](../../docs/images/beacon-ring-replay.png)

[See the narrow layout](../../docs/images/beacon-ring-mobile.png) · [See the approved download](../../docs/images/beacon-ring-export.png)

Check the archive from this exact walkthrough, passing its local path.

```sh
python -I examples/beacon_ring/check.py --zip beacon-ring-domjudge.zip
```

The checker reads the ZIP without extracting or running its contents. It verifies member hashes against the manifest, checks program sources and the PDF header, and compares all six inputs and answers with independently derived expectations. File timestamps, measured limits and PDF bytes can vary by machine. Manifest consistency does not authenticate an archive. No DOMjudge installation is required for this check.

## Browser regression

The [Chrome regression](../../qa/engine_contracts/browser_beacon_ring.mjs) uses the existing Windows browser harness, Node 24 and installed Chrome. Start a fresh copy with the launcher above. In another PowerShell terminal at the repository root run the following **only for the disposable example**. This test approves that example's snapshot.

```powershell
$env:ENGINE_UI_BASE = 'http://127.0.0.1:8787'
$env:STUDIO_DISPOSABLE = '1'
$env:STUDIO_RECOVERY_OUTPUT = 'tmp/beacon-check'
node qa/engine_contracts/browser_beacon_ring.mjs
python -I examples/beacon_ring/check.py --zip tmp/beacon-check/beacon-ring-domjudge.zip
```

The test blocks the chat API, exercises the real generator, verifier, replay and release controls, and captures the workspace at 1280 × 1024 and 390 × 844. Its records cover this package and local execution. They do not establish that a contest judgehost has accepted it.

## Dependencies and data

The problem, input strings and programs were created for this repository. All tests are synthetic. No contest archive, personal information or provider transcripts are used. The example metadata declares the license as `unknown`. This example grants no additional license.

The app uses [pinned Python packages](../../requirements.txt), including LangGraph 1.2.20 and LangChain 1.4.9. Its browser assets include [Monaco 0.44.0](../../web/vendor/monaco/README.md), [Marked 18.2.1 and DOMPurify 3.4.18](../../web/vendor/studio/manifest.json). The [Monaco](../../web/vendor/monaco/LICENSE), [Marked](../../web/vendor/studio/marked-LICENSE.txt) and [DOMPurify](../../web/vendor/studio/dompurify-LICENSE.txt) notices remain with the vendored files.
