-- WhatsApp lines shown on the approvals page. The Data API has no policy.

create table approval_chat (
  id text primary key,
  role text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint approval_chat_role_ck check (role in ('request', 'reply'))
);

alter table approval_chat enable row level security;

revoke all on table approval_chat from anon, authenticated;
