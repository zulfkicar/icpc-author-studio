# Author Studio roadmap

**Current priority — [Manual authoring recovery](docs/RECOVERY.md).** T37 and
the remaining research backlog are paused. The first acceptance test is a
setter taking a fresh problem through verification and DOMjudge import without AI.

T34 finds reproducible
mismatches in weighted interval scheduling. T35 keeps both witness versions in
chat. T36 shows which saved tests catch each mutant and which mutants survive.
The version gates below record the earlier plan.

## Where we are

| Track | Status | Evidence |
| --- | --- | --- |
| Studio Releases 1–4 | Implemented across the 58-item experience plan | Draft recovery and naming, daily workspace navigation, evidence and manual release review, then qualification of the scripted sample and a local DOMjudge import. Broader platform and author qualification sit in V6. [Release records](docs/design/product-experience/README.md) |
| Engine V0–V3 | Implemented as a bounded collaborative slice | Baselines and contracts, scoped effects, durable chat and steering, proof and test collaboration, and reviewable stage results. [Implementation record](docs/implementation/v0-v3/README.md) |
| Engine V4 | In progress locally | T34 passed 20 focused checks, including three compiled Isolate journeys. Planning in those journeys was scripted. [T34 verification](docs/implementation/T34-WEIGHTED-CAMPAIGNS.md) |

## V4 · Correctness investigation

| Order | Item | Done when |
| --- | --- | --- |
| ✓ | **T34 · Differential campaigns** | Weighted scheduling has a validated generator, independent subset oracle, seeded samples, a bounded exhaustive grid, and a saved receipt. |
| ✓ | **T35 · Replay and reduce counterexamples** | Replay the saved input against the recorded candidate and endpoint rule. Check legal simplifications within a budget and keep both witnesses in chat. [Replay and reduction](docs/implementation/T35-COUNTEREXAMPLES.md) |
| ✓ | **T36 · Test-by-mutant matrix** | Compare the correct control and each mutant against saved campaign tests. Keep valid kills, survivors, build failures and unresolved cells distinct. [Mutation matrix](docs/implementation/T36-MUTATION-MATRIX.md) |
| 3 | **T37 · Validator audit** | Try legal boundary cases and malformed or relationally invalid inputs. Show where the validator disagrees with the stated constraints, crashes, or leaves a gap. |
| 4 | **T39 · Scheduling relations** | Add a small set of relevant metamorphic checks with explicit preconditions, such as input permutation. An applicable check has bounded receipts and an inapplicable one is rejected visibly. The general registry follows in V7. |
| Before V5 | **T28–T32 · Prompt and skill depth** | Give the scheduling workflows researched methods, worked examples and explicit evidence requirements. Test when the agent should ask the author, run a tool, challenge a proof, or hand work back. |

Start with the validator skill alongside T37, then deepen the scheduling
procedures for specification, proofs, complexity, oracle construction,
counterexample reduction, and mutation review. Use contest specifications and
attributed algorithm references to build examples with a correct case, a
plausible mistake, and a boundary case. Each procedure should state when to use
it, what inputs it needs, what evidence it produces, and when to stop.

Audit the Studio prompts and procedures alongside the classic prompt loader
and Markdown skills. Keep the always-loaded prompts short and specific to the
stage. Retrieve the relevant method and examples when needed. Match each
instruction to the available tools and the author's authority. A skill's
acceptance check exercises the actual workflow, including how the agent
handles missing or conflicting evidence. [Original skills and prompts backlog](docs/plans/system-depth/04-BACKLOG.md#f3--deep-authoring-knowledge)

**Exit gate.** Start from chat and find, replay and minimize a legal mismatch.
A correct alternative must pass, an invalid input must be rejected, and the
author must be able to steer the investigation and inspect the evidence.

## V5 · Evidence, history, and delivery

The saved-workspace flow already verifies, reviews and exports a package with
human approval. V5 connects that workflow to the engine's specification and
evidence, so the author can see why a particular revision is ready to review.

1. **Evidence and readiness** — Link statements, proof obligations, candidate
   source, tests and receipts. Show stale or unknown results beside the check
   that can resolve them. Cover keyboard navigation of evidence and review.
2. **Engine-backed delivery** — Assemble delivery readiness for the supported
   exact-output batch profile using the existing saved-workspace controls.
   Tie approval and ZIP generation to the exact verified snapshot. Exercise
   legacy import, stable naming, and a DOMjudge import from a clean profile.
   Extend the review and delivery prompts to cite these checks and retain
   unresolved editorial, difficulty, and provenance questions for the author.
3. **History and restore** — Browse prior decisions, candidate revisions and
   receipts. Preview and apply a deliberate restore, with dependent evidence
   and approvals re-evaluated against the restored state.
4. **Portability of a handoff** — Produce a shareable evidence summary with the
   chosen audience, source revision, remaining work, and allowed artifacts.

**Exit gate.** The author can inspect the evidence, approve and export the
exact verified revision, then see the approval become historical after an edit.
A restore round trip preserves provenance and requires fresh approval for
the restored snapshot.

## V6 · Qualification and local distribution

1. **Provider and worker conformance** — Test structured-output failures,
   disconnects, cancellation, usage limits, and isolation. Keep offline,
   compiled-worker, provider and browser results independently visible.
2. **Supported installs and recovery** — Rehearse clean Linux and Windows/WSL2
   setups, legacy migration, backups, upgrade and rollback. Pin toolchains and
   transitive dependencies and settle licensing and third-party notices.
3. **Independent evaluation** — Freeze the held-out corpus and rubric before
   scoring. Compare with a simple loop using the same tools and measure what
   collaboration adds. Compare the original and revised prompt and skill
   bundles under matched models, tools, and budgets. Record false positives,
   missed defects, usage and timings. Keep evaluation fixtures separate from
   the public sample and worked examples.
4. **Author pilot and portfolio evidence** — Observe independent setters,
   include real package round trips and accessibility checks, and publish a
   reproducible example and redacted trace with intervention and recovery shown.

**Exit gate.** A fresh local install and rollback pass with recorded evidence.
Public claims cite the specific model, worker, platform and human checks that
support them.

## V7 · Selective expansion

1. **New judging profiles** — Expand checker and package coverage, then qualify
   interactive tasks where there is demonstrated demand. Give each supported
   profile its own protocol, fixtures and import checks.
2. **More problem families** — Add a second domain method and independent
   oracle after the scheduling profile is evaluated. Extend the metamorphic
   registry and qualify each new family on held-out examples.
3. **Separate pilots** — Evaluate one formal proof workflow, an optional
   AgentDriver adapter, and shared-author work as separate proposals. Promote
   a pilot after a measurable benefit and its own verification.

**Exit gate.** Each expansion has its own scoped contract, evidence and
supported-platform statement.

See the [original C2 version plan](docs/research/agentic-engine-portfolio/07-ROADMAP-AND-PORTFOLIO.md)
and [engineering backlog](docs/plans/system-depth/04-BACKLOG.md) for design history,
task IDs and the original acceptance criteria.
