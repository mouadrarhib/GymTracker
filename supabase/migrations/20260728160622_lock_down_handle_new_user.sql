-- Postgres grants EXECUTE to PUBLIC by default for new functions, which
-- makes any SECURITY DEFINER function in the public (API-exposed) schema
-- callable directly via /rest/v1/rpc/handle_new_user by anon/authenticated
-- roles. It's only meant to run as the auth.users insert trigger — trigger
-- invocation doesn't require the firing role to hold EXECUTE, so revoking
-- it here doesn't affect signup.
revoke execute on function public.handle_new_user () from public, anon, authenticated;
