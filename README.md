# Author Studio

A local workspace for ICPC problem setters. Write a statement, build test data, run competing solutions and approve a DOMjudge ZIP from the same editor. AI assistance is optional.

**A passing sample can hide a wrong solution.** In *Beacon Ring*, `101` means two lit beacons separated by a dark one. The first and last positions touch. The straight-line solution prints **1**. The circular solution prints **2**.

![Studio showing the actual line.py source, the seed 2 wrong answer, expected 2 versus actual 1, and the replay control](docs/images/beacon-ring-verified.png)

## Reproduce the failure

From the repository root with Python 3.13, run this standard-library check.

```sh
python -I examples/beacon_ring/check.py
```

```text
Sample 00111010: both programs print 3
Seed 2 101: line.py prints 1, ring.py prints 2
Reference agrees with the oracle on 510 rings of lengths 1-8
```

The check executes both programs and the validator. It also compares the reference with an independent search over every binary ring up to length eight. [Read the proof, inspect the code and check a downloaded ZIP](examples/beacon_ring/README.md).

## Try the workspace

In a Python 3.13 virtual environment, install the [pinned dependencies](requirements.txt) and start a fresh copy of the example.

```sh
python -m pip install -r requirements.txt
python -m examples.beacon_ring
```

Open [Beacon Ring](http://127.0.0.1:8787/#workspace=beacon-ring). In **Tests**, generate five cases starting at seed 1. Save them and build expected answers. In **Verify**, measure limits, verify the package and replay seed 2. **Export ZIP** requires approval of the verified revision.

Full verification builds the statement with `pdflatex`. No API key, judge server or C++ compiler is needed for this example. For your own problems, start `python -m author_studio`. Only run trusted programs and TeX on the host.

[Installation and toolchains](docs/SETUP.md) · [Workspace guide](docs/STUDIO-WORKFLOWS.md) · [Local trust boundaries](SECURITY.md)

## How it works

- **Authoring** — Monaco edits real package files. The statement form updates LaTeX. Generators read a seed and emit one input. Validators check inputs before the setter saves them.
- **Verification** — Studio runs the reference and deliberately wrong programs against saved answers. A report records which tests caught each bug. Changing the package invalidates its release approval.
- **Optional investigations** — LangGraph coordinates chat, author decisions and evidence. Weighted scheduling supports an [independent oracle](docs/implementation/T34-WEIGHTED-CAMPAIGNS.md), [counterexample reduction](docs/implementation/T35-COUNTEREXAMPLES.md) and [mutation coverage](docs/implementation/T36-MUTATION-MATRIX.md). Beacon Ring supplies its own oracle.

This is a single-user local application. A successful package check covers the saved tests. Contest import and judgehost execution are separate steps. [Verification records](docs/README.md#verification-and-roadmap) distinguish local, scripted and live checks.

[Architecture](docs/ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Dependencies and example data](examples/beacon_ring/README.md#dependencies-and-data)
