# Recommended build roadmap

This is the sequenced plan for the Zof Sales Engineer Command Center. Each phase has an **exit gate** — do not start the next phase until it passes. Durations are indicative for one focused builder using AI tools, not commitments.

## Overview

| Stage | Phase | Indicative effort | Exit gate |
|---|---|---|---|
| Foundation | 0. Pre-flight | 2–3 days | Owners named, decisions recorded |
| Foundation | 0.5 Reviewable shell | ~1 week | Main shell signed off at `/?demo=1` |
| Internal tool | 1. Foundation | 1–2 weeks | Dev/staging/prod + CI gates working |
| Internal tool | 1.5 Agent control plane | 1–2 weeks | Agents complete tasks via API with human approval and audit trail |
| Internal tool | 2. Pipeline + dashboard | 1–2 weeks | Dedupe and all metric definitions tested |
| Internal tool | 3. Research + evidence + privacy | 2–3 weeks | Sourced briefs, evidence vault, suppression verified |
| Internal tool | 4. Demo/POC studio | 2–3 weeks | Signed criteria, handoff packet, playbooks |
| Internal tool | 5. RFP/security + architecture | 1–2 weeks | Questionnaires answered with backed claims |
| Internal tool | 6. Outreach | 1–2 weeks | Approval flow and opt-out across all paths |
| Internal tool | 7. Analytics + evals + guardrails | 1–2 weeks | Evals in CI, kill switch and spend caps tested |
| Internal tool | 8. Deploy | 3–5 days | Full loop smoke test, restore, rollback |
| Validation | 9. Real-world use | 4–8 weeks | Tool used in real deals; metrics captured |
| SaaS | 10. Productize | 6–10 weeks after validation | Continuity gate passed; 10 paying users; security bar met |

---

## Stage 0 — Pre-flight

**Goal:** remove ambiguity before code exists.

- Assign a named owner to each of the eleven production ownership areas in `master-prompt.md` section 2. One person may hold several; none may be blank.
- Decide: mid-level Zof role or senior SE scope (the brief currently supports both).
- Confirm server access, DNS for `sell.gabochie.com`, HTTPS, LLM keys and monthly budget, enrichment/email adapters, lawful basis and privacy notice.
- Write the decisions into the README. Changing a decision later requires a logged amendment.

**Exit gate:** every checkbox in the pre-build checklist is checked.

## Phase 0.5 — Reviewable shell

**Goal:** the main app shell itself is the clickable prototype used to review workflows and show in interviews.

- Assign the five preview roles (domain expert, UX designer, frontend engineer, GTM/AI engineer, reviewer).
- Build the main `index.html` shell from the acceptance criteria in section 2 of the master brief; no separate preview page.
- Serve sample data through `?demo=1`, clearly labeled as sample data.

**Exit gate:** reviewer walks the full loop with seeded data; no unbacked claims, no autonomous sends, metrics show denominators.

## Phase 1 — Foundation

**Goal:** safe environment to build in.

- Repo, schema, migrations, Zod contracts, auth, rate-limited login.
- Dev / staging / prod with identical config shape; CI gates: typecheck, lint, unit, integration, e2e, evals, invariant checks.
- Layout, command palette, seeded data, structured logging, secret store.

**Progress:** scoped repository, dialect-neutral schema and migration, dev/staging/prod config shapes, rate-limited sessions, tenant-scoped accounts and contacts, suppression, searchable help, sourced-brief AI adapter, agent task lifecycle with human approval, audit log, metrics denominators, and API tests are in place.

**Exit gate:** a trivial change deploys to staging through CI; a deliberate failing test blocks the merge; rollback works.

## Phase 1.5 — Agent control plane

**Goal:** agents become first-class operators alongside the human SE.

- Agent identities, scoped tokens, owners, budgets, and kill switches; identity recorded separately from human identity in the audit log.
- Task queue with claim / progress / complete / escalate states, human approval requests, and structured handoff context.
- Typed API/MCP-compatible tools with dry-run, idempotency keys, and structured errors. Every UI action gets API parity from this point onward.

**Progress:** an agent can claim a sourced research task via API with dry-run, generate a draft with prompt version and cost record, request approval, and a human can approve or reject; the full trail is queryable. The default provider is a sourced fixture until a live model key is configured.

**Exit gate:** an agent claims a research task, runs it via API with dry-run, requests approval, completes after a human approves, and the full trail is queryable.

## Phase 2 — Pipeline and dashboard

**Goal:** the system of record.

- Accounts, contacts, deals, stakeholder map, champion plan, dedupe on domain/email.
- Metric definitions with visible denominators: technical win rate, POC success rate, demo conversion, velocity contribution, demos per deal, hours saved.

**Exit gate:** dedupe and metric formulas verified against a hand-built fixture set; no orphaned records after migrations.

## Phase 3 — Research, evidence, and privacy

**Goal:** sourced inputs and unbacked-claim prevention.

- Research chain with a URL per factual claim, review queue, unverified contacts.
- Evidence vault linking every customer-facing claim to an artifact.
- Privacy controls: lawful basis, source disclosure, permanent suppression checked on every path, retention, DSR workflow, provider due diligence.

**Exit gate:** an AI brief with an unsourced claim is rejected; an opted-out contact cannot appear in import, enrichment, outreach, or export.

## Phase 4 — Demo/POC studio

**Goal:** compress the demo loop that eats 7 hours per custom demo.

- Demo templates, result-first script generator, checkpoints, per-deal customization.
- POC blocked until 3–5 written criteria, decision maker, and decision date exist; engagement risk flags.
- Playbooks, self-service demo assets, and Solutions Architect handoff packet.

**Exit gate:** a demo goes from request to script in minutes; a POC without signed criteria cannot start; handoff packet contains all promised commitments.

## Phase 5 — RFP/security desk and architecture review

**Goal:** senior-level technical work, not just demos.

- Questionnaire ingestion, reusable answer library, evidence-backed answers, "needs human" for unknowns.
- Turnaround tracking, version history.
- Architecture records: integrations, identity, data flows, permissions, competitive evaluations.

**Exit gate:** a sample questionnaire is answered with zero invented claims; turnaround and owner are recorded.

## Phase 6 — Outreach

**Goal:** leveraged follow-up with a human in control.

- AI drafts from research, one CTA, no banned phrases, claim links.
- Draft → approved → scheduled → sent → replied/opted-out; no autonomous sending; edit-rate logging.
- Follow-ups tied to deal next-step dates.

**Exit gate:** opt-out suppression fires immediately; no message can be sent without approval; kill switch stops a play.

## Phase 7 — Analytics, evals, and guardrails

**Goal:** proof the tool works and AI is safe.

- Eval sets (50–200 examples per AI step) running in CI; weekly sample review; senior cuts by segment/risk.
- Agent fleet view: active agents, task state, approvals awaiting humans, failures, spend, overrides, kill switches. Human overrides become eval labels.
- Append-only audit log with separate agent identity, agent authority boundary, per-agent and per-run spend caps, alerts.

**Exit gate:** evals pass after a prompt change; spend cap stops a run; audit log rejects agent writes; kill-switch drill succeeds.

## Phase 8 — Deploy

**Goal:** live at `sell.gabochie.com`.

- Production deploy via staging, HTTPS, health check, tested backup restore, rollback, incident runbook.
- Preview/production parity check.

**Exit gate:** full loop smoke test passes on production; restart survives; rollback tested.

## Phase 9 — Real-world validation

**Goal:** evidence before selling anything.

- Use the tool in interview exercises and real deals; log outcomes honestly, including which tasks were handled by agents and which required human intervention.
- Capture before/after numbers: demo prep time, POC success rate, technical win rate, follow-up latency, hours saved, agent override rate.
- Talk to senior SEs about which modules they would pay for; collect ten expressions of interest.

**Exit gate:** ten concrete users or waitlist entries and a clear pattern of which modules matter.

## Phase 10 — SaaS version (including public-facing marketing pages)

**Goal:** turn the validated internal tool into a product, only after Phase 9.

**10.0 Continuity gate (before tenant work begins)**
- Confirm every guardrail in `master-prompt.md` section 9 held: scoped repository layer, dialect-neutral schema, users/orgs/roles/agents tables, billable `AgentRun` events, host-neutral config, two-tenant isolation fixture in CI.
- Rehearse the SQLite → Postgres migration in staging and verify a full backup restore.
- Move the app to `app.sell.gabochie.com` using config only; confirm the PWA derives demo URLs from its host and that the `?demo=1` sample-data mode still works.

**Exit gate:** no code changes required for the domain move; the two-tenant fixture passes; migration rehearsal succeeds.

**10.1 Tenant foundation**
- Enforce the nullable `tenant_id` already in the schema; row-level isolation; org onboarding; RBAC.
- Billing/metering built from `AgentRun` cost records and usage events.
- Per-tenant audit log, data retention settings, and DSR handling.

**10.2 Public-facing marketing site (frontend)**
- At launch: move the app to `app.sell.gabochie.com` and serve marketing pages at `sell.gabochie.com`. Link the live app from the marketing site with `?demo=1` as the interactive demo; there is no separate preview page.
- Same design system as the app; statically rendered where possible; Core Web Vitals budgets; WCAG AA; sitemap and structured metadata for SEO.
- Required pages:
  - **Home** — one-line value proposition, interactive preview embed, three outcome metrics, primary CTA.
  - **Product pages** — Research agent, Demo/POC studio, Evidence vault, RFP/security desk, Analytics/evals, Outreach queue. Each shows the workflow, a screenshot from the real app, and the metric it improves.
  - **Use-case pages** — AI product sales, enterprise security reviews, regulated buyers, solo SE vs team, agentic GTM teams (human + agent workflow).
  - **Pricing** — self-serve tiers, annual option, usage-based LLM pass-through disclosed clearly.
  - **Proof** — case studies using your own validated numbers, anonymized where needed; short testimonials from Phase 9 users.
  - **Trust** — security and privacy page, data handling, subprocessors, DPA request, status page.
  - **Learn** — getting-started docs, playbook templates, agent API / tool reference, changelog, FAQ, insights/blog.
  - **Conversion** — lead capture, free trial or template download, email nurture, analytics events on every CTA.
- No fake metrics or invented testimonials on any public page; use only what Phase 9 actually produced.

**10.3 Security and compliance for selling**
- Threat model, pen test, SOC 2 readiness, DPA/privacy policy, incident runbook, subprocessors list.
- Enterprise buyers of this product are the same people who audit vendors — the marketing trust page must be real.

**10.4 Launch gate**
- Ten paying users, measurable activation and retention, support process in place, security bar affordable.

---

## Risks and stop rules

- **Scope creep into SaaS early:** stop if multi-tenant work appears before Phase 9 passes.
- **Unowned production areas:** stop at pre-flight until every area has an owner.
- **AI outputs without evidence:** stop the affected play, fix the claim ledger, then resume.
- **Marketing claims ahead of evidence:** do not publish public metrics or testimonials that Phase 9 did not produce.
- **Provider lock-in:** if an adapter cannot be swapped without editing business logic, fix the boundary before adding features.
