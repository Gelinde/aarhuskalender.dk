drop policy if exists subscribers_public_update on subscribers;
revoke update on subscribers from anon, authenticated;
