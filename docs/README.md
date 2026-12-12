# Documentation

## Using Author Studio

| Guide | What it covers |
| --- | --- |
| [Setup](SETUP.md) | Local install, manual authoring, the scripted sample, providers and data roots |
| [Beacon Ring](../examples/beacon_ring/README.md) | Reproduce a wrong answer, generate tests, verify and check the exported ZIP without a model |
| [Recovery assessment](RECOVERY.md) | First-use blockers, implementation order and manual acceptance checks |
| [Current design](../DESIGN.md) | Chat, workspace navigation, evidence and release interactions |
| [Studio workflows](STUDIO-WORKFLOWS.md) | File management, chat, changes, snapshots, permissions, running and release |
| [Local DOMjudge](DOMJUDGE-LOCAL.md) | Import and judge packages with the pinned local stack |
| [Local trust boundaries](../SECURITY.md) | Credentials, worker modes and safe handling of saved work |

## Developing the app

- [Architecture](ARCHITECTURE.md) maps the current Studio, engine and package tools.
- [State machines](architecture/state-machines.md) describe job, chat and release transitions.
- [Contributing](../CONTRIBUTING.md) gives the scope and commands for offline checks.
- [Technical deep dive](TECHNICAL-DEEP-DIVE.md) and [module map](MODULE-CHEAT-SHEET.md) describe the earlier classic runtime.

## Verification and roadmap

| Record | Scope |
| --- | --- |
| [Studio Releases 1–4](design/product-experience/README.md) | The 58-item experience plan, browser evidence and outstanding qualification |
| [Engine V0–V3](implementation/v0-v3/README.md) | Stage contracts, offline graph tests and repair history |
| [T34 weighted scheduling campaigns](implementation/T34-WEIGHTED-CAMPAIGNS.md) | Chat workflow, independent oracle, replay manifest, budgets and verification |
| [T35 counterexample replay and reduction](implementation/T35-COUNTEREXAMPLES.md) | Exact replay, failure signatures, bounded reduction and durable case pairs |
| [T36 test-by-mutant matrix](implementation/T36-MUTATION-MATRIX.md) | Per-test verdicts, correct control, coverage limits and surviving candidates |
| [Live verification](design/author-studio/VERIFICATION.md) | Scoped provider, worker and package experiments with their limitations |
| [Current roadmap](../ROADMAP.md) | Upcoming engine versions, ordered items and release gates |
| [C2 engine design](research/agentic-engine-portfolio/07-ROADMAP-AND-PORTFOLIO.md) | Original investigation, delivery and qualification plan |
| [System audit](plans/system-depth/README.md) | Original integrity findings and the earlier engineering backlog |

These reports describe the version and test mode recorded at the time. Start
with the current setup and architecture guides for day-to-day use.

The repository includes reproducible tests, selected synthetic screenshots,
and summaries of live checks. Raw development transcripts, captured local
state and private configuration belong in a local archive.
