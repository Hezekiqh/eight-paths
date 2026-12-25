-- How many messages each phone, and everyone together, sent to the AI guide per day (UTC).
-- Only the guide function touches these tables. No message text is stored.
create table public.guide_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  n integer not null default 1,
  primary key (user_id, day)
);

create table public.guide_total (
  day date primary key,
  n integer not null default 1
);

alter table public.guide_usage enable row level security;
alter table public.guide_total enable row level security;

-- Counts one message. Returns 'ok', or 'user' / 'all' for the limit that was reached.
create function public.guide_take(p_user uuid, p_user_limit integer, p_total_limit integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
begin
  if p_user_limit < 1 then return 'user'; end if;
  if p_total_limit < 1 then return 'all'; end if;

  insert into public.guide_usage as u (user_id, day) values (p_user, today)
  on conflict (user_id, day) do update set n = u.n + 1 where u.n < p_user_limit;
  if not found then return 'user'; end if;

  insert into public.guide_total as t (day) values (today)
  on conflict (day) do update set n = t.n + 1 where t.n < p_total_limit;
  if not found then
    update public.guide_usage set n = n - 1 where user_id = p_user and day = today;
    return 'all';
  end if;

  delete from public.guide_usage where user_id = p_user and day < today - 30;
  return 'ok';
end;
$$;

revoke all on function public.guide_take(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.guide_take(uuid, integer, integer) to service_role;
revoke all on public.guide_usage, public.guide_total from anon, authenticated;
