-- 0011_harden_profiles_and_triggers.sql
-- Security hardening (act 342, applied 12 Dec 2026):
-- 1. Trigger functions should never be RPC-callable by anon/authenticated.
--    They fire from triggers regardless; direct EXECUTE only adds surface.
--    public.is_admin() is deliberately NOT revoked: RLS policies call it
--    as the querying role, so revoking would break admin reads.
-- 2. Users must not be able to set their own stripe_customer_id on
--    scales_profiles (integrity smell flagged by Supabase advisors/audit).
--    Extends the existing plan guard trigger; service-role writes
--    (auth.uid() is null) and admins remain unaffected.

revoke execute on function public.enforce_plan_update() from public, anon, authenticated;
revoke execute on function public.handle_scales_user() from public, anon, authenticated;
revoke execute on function public.enforce_pdf_limit() from public, anon, authenticated;

create or replace function public.enforce_plan_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null for service-role writes (e.g. a Stripe webhook).
  if auth.uid() is not null and not public.is_admin() then
    if new.plan is distinct from old.plan then
      raise exception 'Only an admin can change a plan.' using errcode = '42501';
    end if;
    if new.stripe_customer_id is distinct from old.stripe_customer_id then
      raise exception 'Stripe customer link is managed by billing.' using errcode = '42501';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;
