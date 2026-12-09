
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  created_at timestamptz not null default now(),

  constraint newsletter_subscribers_email_length
    check (char_length(email) <= 254)
);

create unique index if not exists newsletter_subscribers_email_unique
  on public.newsletter_subscribers (lower(email));

alter table public.newsletter_subscribers
  enable row level security;

drop policy if exists "Allow public newsletter subscriptions"
  on public.newsletter_subscribers;

create policy "Allow public newsletter subscriptions"
  on public.newsletter_subscribers
  for insert
  to anon
  with check (
    char_length(email) between 5 and 254
    and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  );

grant usage on schema public to anon;
grant insert on public.newsletter_subscribers to anon;
