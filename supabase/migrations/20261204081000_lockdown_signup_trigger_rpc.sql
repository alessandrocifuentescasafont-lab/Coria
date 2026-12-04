-- Auth users invoke this function only through the database trigger, never as an API RPC.
revoke all on function public.handle_new_user() from public, anon, authenticated;
