-- Requests Hermes sends to the deployed approvals page. Decisions stay here.
-- The Data API has no policy. The dashboard uses the direct database connection.

create table approval_request (
  id text primary key,
  kind text not null,
  channel text not null,
  body text not null,
  decision text,
  reply text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  constraint approval_request_kind_ck check (kind in ('post', 'enquiry')),
  constraint approval_request_decision_ck check (decision is null or decision in ('Y', 'N', 'C'))
);

alter table approval_request enable row level security;

revoke all on table approval_request from anon, authenticated;
