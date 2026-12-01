# STATE.md

## Current Objective

- Build EL-MCG-002, the supervised MCG Property Shoalhaven marketing automation system, one verified phase at a time.

## Current Status

- Milestones 3, 4, and 5 were accepted on 2026-11-20. Publishing stays closed. The dashboard is on https://marketing-engine-bice-gamma.vercel.app with Vercel Authentication off. The staff pages match the design export. Page views do not call Facebook, Instagram, or the droplet. Microsoft login is still later. The final checklist is open. Production is not ready.

## Project Phase

- Phase 5 dashboard, handover, and closure. Accepted on 2026-11-20. Publishing stays closed. The Vercel production alias opens without login. Microsoft login is still later.

## Active Plan

- `docs/plans/phase_5_dashboard_handover_plan.md`

## Active Workstream

- `docs/workstreams/20261120-mcg-marketing-automation/manifest.md`

## Active Role and Gate

- Phase 5 product, UX, engineering, security, growth, and project lead `PASS`. Milestone 5 accepted on 2026-11-20. Publishing stays closed.

## Predecessor Handoff

- `docs/workstreams/20261120-mcg-marketing-automation/project-lead-subagent/handoff.md`

## Pending Remediation

- None recorded.

## Owner Decision

- None.

## Active Instructions

- `/instructions/PROJECT_PLANNING.md`
- `/instructions/ROLES.md` (sections 1–3 and the phase 0 role matrix)

## Active Items

- Record MCG milestone 1 acceptance before writing the phase 2 plan.
- Keep S0-1 and S0-2 for phase 3, before any network publish.

## Files in Active Use

- `docs/plans/phase_5_dashboard_handover_plan.md`
- `docs/plans/phase_4_community_reputation_plan.md`
- `docs/plans/phase_3_approvals_publishing_plan.md`
- `docs/decisions/0003-hermes-draft-profile.md`
- `docs/prompts/marketingprojectlead.md`
- `src/dashboard/`
- `src/dashboard/look.ts`
- `src/approval/bridge.ts`
- `src/intelligence/suggest.ts`
- `scripts/suggest-draft.py`
- `src/community/`
- `docs/workstreams/20261120-mcg-marketing-automation/manifest.md`

## Open Blockers

- None. The worker was not started. Publishing stays closed.

## Attempts Performed

- Preflight reported materialization required. Bootstrap completed after linking `scripts/configuration.test.mjs` from the launch-pipeline skill.
- The prior local history could not be pushed: its commits do not use the required anonymous git identity, and the pre-push hook rejects that history.
- 2026-11-20 product planning: preflight returned `READY` and `bootstrap_required: false`. Bootstrap was not run again.
- 2026-11-20 phase 0 implementation: `npm test` 18 passed, `npm run typecheck` exit 0. `DATABASE_URL` unset, so the migration was not applied.
- 2026-11-20 env split: writing `.env` was rejected by the fail-closed secret-file policy. `.env.example` was left unchanged so the only on-disk copy was not deleted. No secret values were copied into this file.
- 2026-11-20 Supabase link: CLI can see `mcg-marketing-engine` (`frisxbknytwpgaqizthl`). Repo link stores the session pooler host in `supabase/.temp/pooler-url` with no password. A second attempt to write `.env` was rejected. No secret values were copied into this file.
- 2026-11-20 migration apply: local Supabase config and `supabase/migrations/20261120025022_foundation.sql` were created from `db/migrations/001_foundation.sql`. `supabase db push --linked` was rejected by the fail-closed remote-mutation hook. The worker entry is `npm run worker` (local process, A$0). It was not started. `npm test` 28 passed. `npm run typecheck` exit 0. Phase 1 was already implemented and was not rebuilt.
- 2026-11-29 Supabase keepalive: one daily `select 1` from GitHub Actions. Manual run `46231903133` logged `keepalive ok`. Publishing stayed off. The worker was not started.
- 2026-11-29 Dashboard pages: Today, Content, Approvals, Enquiries, Reviews, Visibility, and Performance are separate pages. Side-panel choices open their own page. Visibility compares a saved detail with what a public page shows. The header is the text MCG Property, with no logo. Dashboard, inbox, community, and metrics tests passed 24. `tsc --noEmit` exit 0. The change is not deployed. Publishing stayed off. The worker was not started.
- 2026-11-29 Content is one topic generator. Generate sends a new still prompt to the profile image model. One JPEG came back from that model. Approvals can list Hermes WhatsApp requests when the dashboard runs on this Mac. Publishing stayed off. The worker was not started. The local dashboard is running for generation. The change is not deployed.
- 2026-11-29 Approvals inbox: Hermes can POST and GET `/approvals/inbox` on the deployed site with `APPROVAL_BRIDGE_SECRET`. The page records Y, N, or replacement text. Dashboard tests passed 12. `tsc --noEmit` exit 0. The migration was not applied. The site was not deployed. Publishing stayed off. The worker was not started.
- 2026-11-30 Approvals migration `20261129070400` is on `mcg-marketing-engine`. Production deployment `dpl_3G4GUkTjJjKJ5Xs4JSkr29nVwKAw` is Ready and aliased to `https://marketing-engine-bice-gamma.vercel.app`. `APPROVAL_BRIDGE_SECRET` is set on Vercel Production and on the Hermes profile. The Hermes profile does not have the Vercel protection bypass. Anonymous inbox requests redirect to Vercel login. Publishing stayed off. The worker was not started. The change is not committed.
- 2026-11-30 WhatsApp transcript is on the approvals page. Migration `20261130001838` is applied. Production deployment `dpl_AKM3kXMSiTFRqGMPoFY7G84hCKQS` is Ready. Four stored WhatsApp lines were copied. Publishing stayed off. The worker was not started. The change is not committed.
- 2026-11-30 A six-hour draft is scheduled on the Hermes machine. One cycle posted approval `d144cc` for Facebook and Instagram and stored a JPEG still. Enquiry check returned 16 threads and drafted none. Migration `20261130010348` is applied. Production deployment `dpl_H8ch15mbQTT25swcPjZKajuRstq4` is Ready. Reviews stay manual. Ads are not connected. Publishing stayed off. The worker was not started. The change is not committed.
- 2026-11-30 Enquiries can send a reply typed on the page to Facebook or Instagram. The inbox list and the open thread scroll. An unattended reply still does not send. Publishing stayed off. The worker was not started. The change is not committed.
- 2026-11-30 The staff dashboard uses the light sidebar layout. Pages are Today, Content, Approvals, Inbox, Reviews, Visibility, Results, Ads, AI crew, and Settings. Posting stays off. Ads stay disconnected. Production deployment `dpl_AqGisGB4UTxub8zfodLeJtFschF1` is Ready. The change is not committed.
- 2026-11-30 The staff pages were redrawn from the design export. A page view no longer waits on Facebook, Instagram, or the droplet. Production deployment `dpl_7TNgNCebpCN8dnKeNpEiSZJqTmDQ` is Ready and aliased to `https://marketing-engine-bice-gamma.vercel.app`. Vercel Authentication stays off. The public Inbox is the design sample and does not show live customer threads. Publishing stayed off. The worker was not started. The change is not committed.

## Decisions and Assumptions

- `origin` is `https://github.com/MCG-Property/marketing-engine.git`. The previous `origin` (`https://github.com/cam-douglas/agent-instructions.git`) is kept as `template`.
- The published history starts with one anonymous initial commit of the current workspace. The template repository was not rewritten or pushed.
- The blueprint is the product contract. `/launch-pipeline` was not invoked. `STRATEGY.md` was not activated.
- Later phase plan files are not written until the previous phase is implemented and verified. The full stage sequence is section 2 of the phase 0 plan.
- Stack for phase 0: Postgres SQL in `db/migrations/001_foundation.sql`, `pg` and `pg-boss`, no Redis. `beginPublish` is the only path to `PUBLISHING`.
- Worker host: a local Node process on the existing Supabase database. No new paid service. Incremental cost A$0.
- Hermes governor: `marketingprojectlead` on `hermes-droplet-cindy`. See `docs/decisions/0003-hermes-draft-profile.md`.
- S0-1 and S0-2 are open low conditions. They block sending, not the existence of the foundation.

## Current Working State

- Phase 0 through the staff dashboard, approval bridge, and page lock are committed on `main`. Publishing stays closed.

## Next Actions

- Vercel Authentication is off so MCG can open the dashboard. Publishing stays off. Do not start the worker. GA4 and Google reviews still wait on MCG details.
- The Supabase keepalive workflow runs one database query a day. A Business Profile API support case is open. Do not submit another application and do not build the Google client while access is unapproved.
- Production is deployment `dpl_7TNgNCebpCN8dnKeNpEiSZJqTmDQ` at `https://marketing-engine-bice-gamma.vercel.app`. Vercel Authentication is off. The staff pages match the design export. A page view does not call Facebook, Instagram, or the droplet. Approvals still reads stored approval requests. A Facebook and Instagram draft is prepared every six hours and waits on Approvals. The public Inbox is the design sample, so it does not load a live customer thread. An unattended reply is not sent. Google reviews stay manual. Ads are not connected. Publish stays disabled. The public site stays on Limecube. The dashboard also opens at `https://marketing.mcgproperty.com.au` and asks for the password stored as `DASHBOARD_PASSWORD` on Vercel. Do not copy that value into the repo. Do not change the apex, www, MX, or nameservers. Production is deployment `dpl_DDu4nPRcEjgvARivXLPoSKahocC4`. This deploy is recorded on `main`.
- Do not declare production ready. The open list is `docs/plans/final_implementation_checklist.md`.
- Do not implement live publishing. The phase 3 plan keeps the kill switch off and does not call Buffer or Meta.
- Do not turn publishing on or start the worker.
- The Hermes profile `marketingprojectlead` can draft only. It must not publish.

## Last Updated

- 2026-12-01 — The staff dashboard, approval bridge, chat, media, and page lock are committed on `main`. `https://marketing.mcgproperty.com.au` asks for a password before any staff page. The value is only in the Vercel production environment. Vercel Authentication stays off. Posting stays off. Production is `dpl_DDu4nPRcEjgvARivXLPoSKahocC4`.
