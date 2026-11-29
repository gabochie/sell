# Master Prompt — Zof Sales Engineer Command Center

> Give the block below to a coding agent as the full brief. It is self-contained.

---

## 0. Objective

Build and deploy a **single-operator web application** called **Zof Sales Engineer Command Center** at **`sell.gabochie.com`**. It is an internal tool for one Sales Engineer, not a public marketing site. Its job is to make the Sales Engineer's work measurable, repeatable, and fast: account research, enrichment, custom demos and POCs, technical credibility, and AI-assisted follow-up. It will also serve as the work sample in a Zof interview process that explicitly includes a "practical exercise, demo, or work sample."

Build it in phases, verify each phase, and end with a working deployment. Do not stop at a plan or a mockup.

### Pre-build checklist (confirm before writing code)

- [ ] Name an owner for each of the eleven production ownership areas in section 2.
- [ ] Confirm server access, DNS control for `sell.gabochie.com`, and HTTPS provisioning.
- [ ] Choose the LLM provider, secure the API key, and set the monthly spend cap.
- [ ] Choose enrichment and email adapters, or start with CSV import and email dry-run only.
- [ ] Confirm lawful basis, privacy notice, and suppression paths for enriched contacts.
- [ ] Confirm target scope: the mid-level Zof posting, or the senior SE scope in section 1.2 (the prompt currently serves both).
- [ ] Confirm who acts as domain expert and reviewer for the Phase 0 preview sign-off.

---

## 1. Position analysis — what this role is actually measured on

Source: Zof's Sales Engineer posting (Accra, full-time, mid-level, on-site, GHS 5,500–11,000/month) plus 2026 presales/GTM research.

**The posting says the role must:**
- Win deals with **working software**.
- Build custom **demos and proof-of-concepts** that prove value before a contract is signed.
- Carry **technical credibility through the sales cycle**.
- Use **AI agents** for a leveraged GTM motion: research, enrichment, and follow-up automated so humans spend time where it counts.
- Be equivalent to Solutions Engineer / Solutions Consultant / technical pre-sales.
- Be done by someone who **builds fast, communicates clearly, and enjoys being the technical proof in the room**.

**Critical reading — the real bottlenecks:**
- Demo prep is the time sink: ~28% of SEs spend 6+ hours preparing one demo; a custom demo averages ~7 hours; buyers stay engaged only ~5 of ~15 minutes. Speed and a "result first" demo structure matter more than feature tours.
- POCs are where deals slip: 4–8 weeks, and a POC without **written success criteria signed before kickoff** is just a free trial. Abandoned POCs must count in the denominator.
- Technical win rate, POC success rate (criteria pass **and** closed-won), demo conversion (advanced within 14 days), and days saved to close are the honest outcome metrics. Activity dashboards are not.
- Deals take ~3 demos on average; automated demo touchpoints correlate with higher win rates and faster cycles.
- For AI in GTM, most value is at autonomy levels 1–4: structured classification/extraction, sourced research briefs, drafts into a review queue. Level 5 (autonomous consequential actions) is high-risk and off-limits here.
- Humans must own: replies to interested prospects, tier-1 accounts, anything making commitments, and final send approval. Automate research; keep humans on the relationship.

**Operator profile:** a self-taught builder who has shipped five live products (buildcostgh.com, design.gabochie.com, ghbc.gabochie.com, soft.gabochie.com, klagon.org) and marketed each business experiment personally. Fast, autonomous learner; no shipped AI product yet. The tool must convert that evidence into the specific proof this role asks for, and make the AI gap closable on the job.

**Zof's own brand is "verify what AI builds; control what goes live."** The tool must embody that: every claim used in a demo, email, or POC links to a backed artifact, and nothing AI-generated goes out unreviewed.

### 1.1 Production-grade gap analysis (completed before build)

| Gap in the first draft | Why it breaks a senior/production tool | Decision now added |
|---|---|---|
| Scope written for the mid-level posting only | Senior SEs own technical discovery, RFP/RFI and security questionnaires, architecture reviews, champion plans, and handoff to Solutions Architects | Senior scope added in 1.2 and modules 3.9–3.12 |
| Five roles cover only the preview HTML | No named owner for backend integrity, integrations, testing, security, privacy, SRE, or AI evals | Production ownership areas added in section 2 |
| Opt-out handled, but no lawful basis, source disclosure, retention, or data-subject requests | Enriched B2B contacts are personal data; an objection is absolute and the suppression record must be kept, not deleted | Module 3.13 and privacy ownership area |
| "Deploy" treated as a single step | Production grade needs dev/staging/prod, CI gates, tested backups, observability, alerts, rollback, incident runbook | Section 6 and phase gates in section 7 |
| Metrics only cover the demo/POC funnel | Senior deals need risk, champion strength, RFP turnaround, security-review cycle time, and segment cuts | Module 3.1 additions |
| Agent governance lacks an authority boundary and spend controls | Agents must have zero authority over their own guardrails; LLM cost needs caps and reporting | Section 4 rules 9–12 |
| Agents treated as hidden functions, not users | Agent operators need identity, task queues, scoped tools, and oversight; UI-only features are unusable by agents | Dual actor model in 1.3 and agent control plane in Phase 1.5 |
| Preview and production can drift | A prototype that does not match the live app misrepresents the product in interviews | Preview parity check in section 8 |

### 1.2 Senior-level scope the tool must serve

- Own **technical discovery** and the technical-win strategy with the AE from first call to signed contract.
- Multi-thread stakeholders: champion, economic buyer, technical evaluator, security, procurement, legal. Maintain a **champion plan** and flag single-threaded deals as at risk.
- Lead **RFP/RFI and security questionnaire** responses with accurate, evidence-linked answers and turnaround tracking.
- Support **architecture reviews** and integration discussions: REST APIs, OAuth, SAML/OIDC, SCIM, webhooks, and permission-aware retrieval — the stack enterprise buyers ask about for AI products like Zof's. Run competitive evaluations.
- Build reusable self-service demo assets and playbooks; feed field patterns back to product; hand off documented requirements to Zof's **Solutions Architect** at technical win.
- Own the accuracy of **anything** put in front of a customer, whether or not AI helped produce it.

### 1.3 Human and agent actor model (dual audience)

The tool is used by **humans and agents as first-class actors**. Agents are not background functions hidden inside a workflow; they are identifiable operators that receive tasks, produce artifacts, request approvals, escalate, and are measured.

**Human actors:** Sales Engineer (primary operator and approver), Account Executive (deal context), Solutions Architect (handoff recipient), domain expert/reviewer, privacy/compliance owner. Humans own relationships, commitments, final sends, and approvals.

**Agent actors** — each with its own identity, owner, scope, budget, and kill switch:

| Agent | Job |
|---|---|
| Research agent | Sourced account briefs and ICP classification |
| Enrichment agent | Contacts, verification, provider calls |
| Demo builder agent | Per-deal demos and result-first scripts |
| POC monitor agent | Engagement, criteria checks, risk flags |
| RFP/security agent | Questionnaire answers with evidence links |
| Follow-up agent | Drafts and scheduling |
| Analytics/eval agent | Metric snapshots, eval runs, anomaly alerts |

**Agent-facing requirements:**
- Every UI action is also available through the API. No capability is UI-only.
- Expose narrow, typed tools (MCP-compatible adapter) with dry-run, idempotency keys, and structured errors.
- Agent task queue with claim / progress / complete / escalate states; agents can request human approval and hand off with structured context.
- Agent identity is recorded separately from human identity in the audit log and on every artifact.
- Per-agent permissions, rate limits, spend caps, and scope; least privilege by default.
- **Agent fleet** view for humans: active agents, current tasks, approvals awaiting humans, failures, spend, overrides, kill switches.
- Human feedback on agent output becomes eval labels; overrides are logged and sampled into weekly review.
- Agents never approve their own work, never change guardrails, never send, and never make commitments.

Design for both audiences at once: a dense human command center and a machine-readable control plane. Neither is a wrapper around the other.

---

## 2. Product principle

One loop, measured end to end:

**Account signal → sourced research brief → qualified deal → custom demo/POC with signed criteria → human-led technical conversation → follow-up → closeout handoff → measured outcome.**

Every step is logged so metrics and AI evals are computed from real activity, not memory.

### Roles required to build the preview HTML

The preview HTML is a fast, static, clickable prototype of the command center. One person can hold all of these roles — the operator's builder + marketer + fast-self-learner profile covers them — but each role must be explicitly exercised, not assumed:

| Role | What this person is accountable for | Competency check |
|---|---|---|
| **Sales-engineering domain expert** | Workflow fidelity: correct stages, demo/POC sequence, signed criteria, evidence-linked claims, honest metrics with denominators | Can explain why a POC without written criteria is a free trial, and why a demo must open with the result |
| **Product / UX designer** | Information architecture, dense-but-usable layout, status language, keyboard-first navigation, empty states | Can lay out the dashboard so today's queue is visible in one screen |
| **Frontend engineer** | Semantic HTML, CSS layout, vanilla JS interactions, responsive behavior, accessible controls | Can ship the app shell as a self-contained, dependency-light page with tokenized styling and host-aware links |
| **GTM / AI engineer** | Shape of agent outputs in the UI: sourced briefs, review queues, run logs, kill switches | Can show where a human approves an AI draft and where an evidence claim is attached |
| **Reviewer / QA operator** | Validate against section 8: no unbacked claims, no autonomous sends, metrics show denominators | Can walk the full loop with seeded data and spot a missing source |

**Hand-off rule:** the domain expert defines the screens and states; the designer arranges them; the frontend engineer builds them; the GTM engineer supplies realistic agent output shapes; the reviewer signs off before the preview is published.

**Reviewable shell decision (supersedes the separate preview page):** the main `index.html` shell is the review artifact; no standalone preview page is built. Its acceptance criteria are: command-palette overlay (`Cmd/Ctrl+K`); dashboard with today's queue and the five outcome metrics with visible denominators; accounts/deals table with dedupe indicator and ICP fit; a sourced account brief showing one URL per claim; demo/POC board with a POC blocked until success criteria are signed; evidence vault with claim → artifact links; outreach queue with draft → approved → sent states and an opt-out suppression; and an agent-run log with model, prompt version, cost, and kill switch. Sample data is shown via `?demo=1` and labeled as such. Interactions are local state only — no network calls, no real sending. Responsive to tablet.

### Production-grade delivery roles (ownership areas)

The preview roles are not sufficient for production. These ownership areas must each be **named** before the build starts; one person may hold several, but unowned areas are not allowed. This mirrors the seven-capability model used by modern small SaaS teams: clear product ownership plus shared standards for testing, security, deployment, and AI use.

| Ownership area | Accountable for | Minimum bar before release |
|---|---|---|
| **Product owner / senior SE domain expert** | Outcomes, priorities, acceptance criteria, senior workflow fidelity | Can defend each module against a real senior deal |
| **Core product + backend engineer** | Business rules, data integrity, migrations, API contracts | Schema reviewed; migrations reversible; no orphaned records |
| **Frontend / product experience engineer** | Workflows, accessibility, preview-to-production parity | WCAG AA on core flows; preview screens match live screens |
| **Platform architecture & integration engineer** | Module boundaries, adapters (LLM, enrichment, email, calendar), auth/identity | Adapters swappable; no provider hard-coded into business logic |
| **Data engineer** | Dedupe, retention rules, backup/restore, audit-log integrity | Restore tested from a real backup; audit log append-only |
| **AI engineer / eval owner** | Prompts, agents, eval sets, model gateway, cost and latency | Evals run in CI; per-run cost/latency recorded; kill switch tested |
| **Quality engineer** | Test strategy, unit/integration/e2e, invariant gates, regression | Invariant floor non-skippable; full loop covered by e2e |
| **Security & governance engineer** | Threat model, secrets, least privilege, prompt injection, agent permissions | Threat model documented; agent has zero authority over guardrails |
| **Privacy / compliance owner** | Lawful basis, source disclosure, suppression, retention, DSR handling, provider due diligence | Suppression verified across all paths; retention policy documented |
| **Cloud platform / SRE** | CI/CD, dev/staging/prod, observability, SLOs, alerts, rollback, incident runbook | Staging deploy works; alert fires on a deliberately broken health check |
| **Agent platform / tool-surface engineer** | Agent identities, task queue, API/MCP parity, dry-run and idempotency, fleet view | An agent completes a task end to end via API with a human approval and a full audit trail |

**Rule:** the safe path is the easy path — repo templates, preconfigured test pipelines, and approved agent configs, with documented exceptions. Do not begin Phase 1 until every area has a named owner.

---

## 3. Required modules

### 3.1 Command Center dashboard
- Today's queue: demos due, POCs at risk (no engagement in 7 days, criteria unsigned, decision date slipping), follow-ups overdue, research briefs awaiting approval.
- Outcome metrics with definitions and denominators visible on hover: technical win rate, POC success rate, demo conversion (14-day), velocity contribution (days saved), demos per deal, hours saved vs. baseline.
- Single **command palette** (`Cmd/Ctrl+K`): create account, create demo request, run research, approve draft, log outcome. Keyboard-first.

### 3.2 Accounts, contacts, deals (CRM-lite)
- Account: domain, name, industry, ICP fit (`yes` / `no` / `uncertain`), fit reason with sources, owner, stage.
- Contact: name, title, stakeholder role (champion / economic buyer / technical / blocker), email, verification source.
- Deal: account, stage, value, AE, next step, next-step date, decision date, status (open/won/lost), loss reason.
- **Deduplicate on domain and email from day one.** Required fields enforced before an agent gets write access.

### 3.3 Research and enrichment agents (read-only, then drafts)
- Input: company domain or name. Output: **sourced account brief** — what they do, likely pain, trigger events from the last 90 days, likely stakeholders, tech signals from careers/job posts, ICP classification with reason, and a URL for every factual claim.
- Research chain: fetch website → extract facts → check careers/news → classify fit → write brief. Sources are mandatory; unsupported claims are dropped, not guessed.
- Enrichment: provider adapter interface (pluggable) plus manual CSV import fallback; contacts created as **unverified** until confirmed.
- All outputs land in a review queue. No writes to deal stages without human approval.

### 3.4 Demo / POC studio
- Demo request form: buyer pain, desired outcome, use case, audience, decision date.
- Reusable demo component library (screens, sample datasets, logos, scripts) so a per-deal demo takes minutes, not hours.
- Generated demo script using **"do the last thing first"**: open with the finished result, connect each feature to a buyer number, checkpoints every 3–5 minutes, 30–45 minute delivery plan.
- POC record: 3–5 written success criteria with pass/fail thresholds, named decision maker, decision date, sign-off state. **Block kickoff until criteria and decision date are filled.**
- Engagement tracking during POC (last activity, logins/views) and a risk flag when idle >7 days.
- Closeout: generate a handoff document with technical assumptions, integrations, validated criteria, and contract-trace links mapping promises to what was built.

### 3.5 Outreach and follow-up queue
- AI drafts personalized emails from the research brief: one low-friction CTA, no banned hype phrases, every factual claim linked to an evidence item.
- Statuses: draft → approved → scheduled → sent → replied / opted-out. **Opt-out language always wins and immediately suppresses the contact.**
- No autonomous sending. All drafts require human approval. Log apply/edits to measure edit rate.
- Follow-up reminders tied to deal next-step dates, not arbitrary cadences.

### 3.6 Evidence vault / claim ledger
- `EvidenceClaim`: claim text, supporting artifact (URL, benchmark, screenshot, doc), source, verified by, verified at.
- Demo scripts, emails, and POC criteria reference claim IDs. UI blocks "unbacked" claims from being used in customer-facing material.
- This is the differentiator: it makes Zof's verification brand operational.

### 3.7 Objection and technical Q&A library
- Capture objections per deal, attach backed evidence claims, mark reusable, and surface the best answer during live demos (searchable from command palette).

### 3.8 Analytics and AI evaluation
- Outcome metrics per module, per play, per account segment.
- Eval sets: 50–200 labeled examples per AI step (classification, extraction, drafting rubric). Measure accuracy/precision/recall for structured tasks; factual accuracy, relevance, length, tone, single CTA, and brand safety for drafts.
- Re-run evals on every prompt/model/input change. Weekly sample review of 20 production outputs per play. Track "uncertain" rate, skip rate, and human edit rate. **Kill switch** per play.
- Senior cuts of the metrics: technical win rate by segment, deal risk score, champion strength, RFP/RFI turnaround, security-review cycle time, and reuse rate of demo assets.

### 3.9 Technical discovery and stakeholder map
- Discovery record per deal: business problem, technical requirements, constraints, decision criteria, success measures.
- Stakeholder map with role, influence, stance, and last contact; champion plan with next action. **Flag single-threaded deals as at risk.**
- Technical risk register: blockers, owner, due date, escalation path to Product, Security, Legal, or Solutions Architecture.

### 3.10 RFP / RFI / security questionnaire desk
- Ingest questionnaires (CSV/PDF/text) and map each question to a reusable answer backed by an `EvidenceClaim`.
- Status per answer: draft → verified → approved → sent. Unknown answers are marked **"needs human"**, never invented.
- Track turnaround time, internal owner, and version history; reuse library improves with each deal.

### 3.11 Architecture review and integration designer
- Capture target-state architecture notes, integration points (REST, OAuth, SAML/OIDC, SCIM, webhooks), data flows, permissions model, and deployment assumptions.
- Competitive evaluation record: where the product fits, where it does not, and the evidence for each claim.
- Every architecture statement links to evidence; AI-generated diagrams are labeled as drafts until reviewed.

### 3.12 Self-service demo assets, playbooks, and SA handoff
- Publish reusable demo environments and scripts by segment/vertical/use case; track reuse count and freshness.
- Playbook authoring: demo talk tracks, objection responses, and evaluation standards for the team.
- Handoff packet to Zof's **Solutions Architect** at technical win: business drivers, requirements, constraints, validated criteria, architecture notes, and open risks.

### 3.13 Privacy, consent, and data governance
- Record lawful basis and source for every enriched contact; surface source disclosure and privacy notice requirements in the UI.
- **Suppression list is permanent and checked on every path** — import, enrichment, outreach, export. An objection stops processing immediately; the record is retained for suppression, not deleted.
- Data-subject request workflow with jurisdiction-specific deadlines; retention rules per record type; provider due-diligence checklist before an enrichment/email adapter is enabled.
- Audit log of who accessed or changed personal data, append-only.

---

## 4. AI governance rules (non-negotiable)

1. Start agents **read-only**; add write tools one at a time with scoped permissions.
2. Prefer **narrow tools** (e.g. `update_contact_title(id, title)`) over generic record writers.
3. Every write tool supports a **dry-run** that proposes changes for human approval.
4. Cap records changed per run; log every tool call with inputs, outputs, and the agent's stated reason.
5. Treat web pages, emails, and documents as **untrusted data**, never instructions. Restrict tool access after reading external content; require approval for consequential actions triggered by it.
6. No autonomous sends, no autonomous stage changes, no autonomous commitments on pricing or timelines.
7. Every AI output is attributable to a model, prompt version, inputs, and cost/latency record (`AgentRun`).
8. Every factual customer-facing claim must resolve to an `EvidenceClaim`.
9. Agents have **zero authority over the guardrails** that constrain them — no access to CI gates, branch protection, audit logs, kill switches, or permission brokers.
10. Append-only audit log of every agent decision and human approval; logs cannot be edited by an agent.
11. Per-run and per-month LLM spend caps with alerts; a run that exceeds budget stops and reports rather than continuing.
12. External content is data, never instruction; after reading external content, agents lose write access until a human re-authorizes the step.

---

## 5. UX requirements

- Dense, fast, keyboard-first; dark theme; responsive down to tablet.
- One screen per module; no nested settings mazes; forms inline.
- Status colors are meaningful and consistent: draft / awaiting approval / at risk / done.
- Every metric shows its denominator and time window.
- Empty states teach the next action. No decorative dashboard widgets.
- Dedicated **agent fleet** screen: active agents, task state, approvals awaiting humans, failures, spend, overrides, kill switches. Every human workflow has a visible agent equivalent where one exists.

---

## 6. Stack and deployment

- **Frontend/backend:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui.
- **Data:** SQLite via Drizzle ORM or better-sqlite3; migrations in repo; automated daily backup. Single-operator scale, no managed database required.
- **Validation:** Zod schemas shared between UI and API.
- **LLM:** provider abstraction with structured outputs; OpenAI and Anthropic adapters; model/prompt version recorded per run.
- **Integrations:** pluggable adapters for web search/fetch, enrichment provider, and email (send disabled by default; dry-run only until explicitly enabled).
- **Auth:** single-operator password or magic link for humans; scoped agent tokens with distinct identities; rate-limit login; no public signup.
- **Agent API:** typed tool layer (MCP-compatible), dry-run and idempotency support, structured error codes, task claim/complete/escalate endpoints; every UI action has API parity.
- **Config:** `.env.example` with all keys; no secrets in repo.
- **Environments:** separate dev, staging, and prod with identical config shape; feature branches get preview deploys. No direct writes to prod data.
- **CI gates:** typecheck, lint, unit + integration tests, e2e full-loop test, evals, and invariant checks. The invariant floor is non-skippable; flaky tests are quarantined, not deleted.
- **Observability:** structured logs, error tracking, per-run LLM cost/latency, uptime health check, and alerts on failed jobs, stalled follow-ups, and suppression-list check failures.
- **Secrets:** environment-level secret store or encrypted file, never in repo; rotate on exposure; document rotation.
- **Testing:** unit for logic, integration for adapters, e2e for research → demo → POC → closeout, plus restore test from backup and a deliberate kill-switch drill.
- **Deploy:** Docker image or PM2 + nginx + Let's Encrypt on the existing `gabochie.com` server; DNS/subdomain `sell.gabochie.com`; HTTPS redirect; health check; one-command deploy script; tested rollback; incident runbook.

---

## 7. Build order (do not reorder)

0. **Reviewable shell** — assign the five preview roles **and confirm every production ownership area in section 2**, then ship the main `index.html` shell with sample data behind `?demo=1`. Reviewer sign-off required before it goes live.
1. **Foundation** — repo, schema, migrations, auth, dev/staging/prod, CI gates, layout, command palette, seed data.
1.5 **Agent control plane** — agent identities and scopes, task queue, typed API/MCP tools, dry-run/idempotency, structured errors, audit identity separation. From here on, every module ships with API parity.
2. **Pipeline + dashboard** — accounts, contacts, deals, dedupe, stakeholder map, outcome metric definitions.
3. **Research + evidence** — research chain, sourced briefs, review queue, evidence vault, privacy/suppression controls.
4. **Demo/POC studio** — templates, script generator, signed criteria, engagement risk, playbooks, SA handoff doc.
5. **RFP/security desk + architecture review** — questionnaire parsing, backed answer library, architecture records, competitive evaluations.
6. **Outreach** — drafts, approvals, opt-out handling across all paths, follow-up scheduling.
7. **Analytics + evals + guardrails** — eval sets in CI, sample review, agent fleet view, kill switches, per-agent spend caps, append-only audit log, metric snapshots.
8. **Deploy** — `sell.gabochie.com`, HTTPS, staging promotion, tested backup restore, incident runbook, smoke test of the full loop, preview/production parity check.

After each phase: run typecheck, lint, tests, evals, and a manual walkthrough from the named owner of each affected area. Fix regressions before moving on.

---

## 8. Definition of done

- A senior deal can go from raw domain → sourced brief → discovery and stakeholder map → custom demo → POC with signed criteria → RFP/security response → human-approved follow-up → SA handoff, with every action logged.
- All outcome metrics compute correctly from logged data, including abandoned POCs, the 14-day demo window, and senior cuts by segment and risk.
- No customer-facing output can be produced without a linked evidence claim and human approval; opt-outs suppress immediately across import, enrichment, outreach, and export; kill switch and spend caps work.
- Suppression records survive deletion requests; source and lawful basis are recorded for every enriched contact; audit log is append-only and agent-proof.
- An agent can complete a task end to end through the API with a human approval, an auditable identity, and a visible fleet state; human overrides become eval labels.
- Evals run in CI and report results; prompt/model/input changes trigger a re-run; full-loop e2e and backup restore pass.
- App is deployed at `sell.gabochie.com` over HTTPS via staging, survives restart, has tested rollback, alerts, and an incident runbook.
- The main shell at `/` supports a labeled sample-data mode via `?demo=1`, passes the section 2 role review, and needs no separate preview page.
- README explains the workflows and the interview talking points: what the tool proves about the operator's fit for Zof's Sales Engineer role.

---

## 9. Non-goals and future SaaS optionality

- No full CRM replacement, no marketing website, no generic chatbot.
- No autonomous outreach or consequential agent actions.
- **No multi-tenant SaaS, billing, or team management in this build.** It is a single-operator tool used by its builder first.
- No fake metrics or placeholder data in the deployed instance.

**Design for SaaS later without building it now:**
- Add a nullable `tenant_id` to every domain table from the start; do not expose it in the UI or enforce tenancy yet.
- Put every read and write through a repository layer that applies tenant scope even when the only tenant is `default`. No direct database access in routes or UI components.
- Keep the schema dialect-neutral (Drizzle, no SQLite-only SQL) and keep migrations reversible. Test a SQLite → Postgres migration in staging before Phase 10 so the upgrade is a rehearsed step, not a rewrite.
- Model users, orgs, roles, and agents as tables now with nullable `tenant_id`; the single-operator login is one user row, not a separate auth system.
- Extend `AgentRun` with billable unit, `tenant_id`, and timestamp so metering can be enabled without changing the data model.
- Keep base URL, product name, and branding in config/env — never hard-coded in code or preview data. The PWA already derives demo URLs from `location.host` with an optional `window.ZOF_CC_CONFIG.appHost` override so the move from `sell.gabochie.com` to `app.sell.gabochie.com` needs no code change.
- Add a two-tenant isolation fixture now and run it in CI with the feature disabled; cross-tenant reads must be impossible by construction.
- Keep all provider interactions behind adapters (LLM, enrichment, email, calendar) so a future tenant-aware version swaps providers without touching business logic.
- Keep the append-only audit log and per-run cost records — they become the metering and assurance foundation.
- Do not build signup, roles, billing, or a public pricing page in this build. Sell the *results* first: use the tool personally, capture the metrics it produces, then offer a done-with-you setup or template to individual senior SEs. Productize into SaaS only after ten paying users validate the workflow and the security/compliance bar is affordable. The later SaaS version must include **public-facing marketing pages** — home, product, use-case, pricing, proof, trust, learn, and conversion pages, with the interactive preview embedded — specified in `roadmap.md` Phase 10.2. Do not publish public metrics or testimonials that real usage did not produce.

---

## 10. Deliverables expected from the coding agent

Source code, migrations, `.env.example`, eval fixtures, README with deploy/run instructions and interview talking points, and a final verification report against section 8.

---

## Research sources

- Zof careers posting (local `careers.md` / `source-scrape.txt`).
- Puppydog, *Sales Engineer Demo Workflow 2026* — https://www.puppydog.io/blog/sales-engineer-demo-workflow
- Navattic, *State of Demo Automation 2026* — https://www.navattic.com/report/state-of-demo-automation-2026
- Rework, *Sales Engineer Metrics* — https://resources.rework.com/guides/sales-engineer-playbooks/sales-engineer-metrics
- GTM Engineer School, *AI Agents and LLMs in Go-To-Market* — https://gtm-engineer-school.com/resources/gtme-handbook/ai-agents/
- TwinAI, *The GTM Engineer Tools by Layer (2026)* — https://www.twinsai.com/resources/gtm-engineering-stack
- Guru, *Senior Sales Engineer* (AI/RAG proof, security reviews, demo environment) — https://ats.rippling.com/guru-careers/jobs/00cc675a-37fd-4e5a-9227-089a594f91b4
- Datadog, *Senior Sales Engineer, FED* (technical strategy, RFI/RFP, POV ownership) — https://careers.datadoghq.com/detail/8144628/
- Appgate, *Senior Sales Engineer* (solution design, SA handoff, RFP security lead) — https://apply.workable.com/j/ADA5752F3D
- Sierra, *Enterprise Sales Engineer* (stakeholder orchestration, accuracy ownership) — https://jobs.ashbyhq.com/sierra/17808d49-e6ab-4237-91b4-7ee153fa08d2/application
- Centizen, *Next-Generation SaaS Engineering Team* (seven ownership areas) — https://www.centizen.com/artificial-intelligence/The-Next-Generation-SaaS-Engineering-Team-How-AI-Is-Changing-Engineering-Organizations/
- Workiva, *AI-Native Quality & Safety* (invariants, agent authority boundaries) — https://workiva.wd503.myworkdayjobs.com/en-US/careers/job/Principal-Engineer--AI-Native-Quality---Safety-_R12779
- ICO, *Business-to-business marketing* and *Collect information and generate leads* (lawful basis, suppression, source disclosure) — https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing
- UnifyGTM, *B2B Data Compliance* — https://www.unifygtm.com/explore/b2b-data-compliance-gdpr-ccpa
