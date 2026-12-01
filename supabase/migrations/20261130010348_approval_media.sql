-- Draft stills shown on Approvals. The Data API has no policy.

alter table approval_request add column media bytea;
alter table approval_request add column media_type text;

alter table approval_request
  add constraint approval_request_media_type_ck
  check (media_type is null or media_type in ('image/jpeg', 'image/png'));
