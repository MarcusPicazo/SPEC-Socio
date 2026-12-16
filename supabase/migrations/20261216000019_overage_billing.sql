-- Extra minutes ($0.25 each past the 500 included) are now charged through
-- a Stripe Billing Meter. Each call reports only the new extra minutes since
-- the last report; this column remembers how many were already reported for
-- the cycle, so a redelivered webhook or two calls at once never charge twice
-- (the update that moves it is conditional on its previous value, and each
-- Stripe meter event carries an identifier Stripe deduplicates).

alter table public.usage_periods
  add column if not exists overage_reported_minutes int not null default 0
    check (overage_reported_minutes >= 0);
