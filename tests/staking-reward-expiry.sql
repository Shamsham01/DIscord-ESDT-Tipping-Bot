-- Run in a test database after the migration. Use temporary copies only.
begin;
create temp table staking_pools (guild_id text, pool_id text, current_supply_wei text, updated_at timestamptz);
create temp table staking_pool_reward_distributions (guild_id text, pool_id text, distribution_id text, distributed_at bigint);
create temp table staking_pool_user_rewards (guild_id text, pool_id text, distribution_id text, claimed boolean, expired boolean, reward_amount_wei text);
insert into staking_pools values ('g','p','100',now());
insert into staking_pool_reward_distributions
select 'g','p',i::text,floor(extract(epoch from now())*1000)::bigint - case when i=501 then 86399999 else 86400000 end
from generate_series(1,501) i;
insert into staking_pool_user_rewards values
('g','p','501',false,false,'1'), ('g','p','500',false,false,'20'),
('g','p','500',true,false,'3'), ('g','p','500',false,true,'4'),
('g','p','499',false,false,'5');
do $test$
begin
  execute replace(pg_get_functiondef('public.expire_staking_rewards(text[])'::regprocedure), 'public.', 'pg_temp.');
  if pg_temp.expire_staking_rewards(array['501'])->>'expiredCount' <> '0' then raise exception 'early expiry'; end if;
  if pg_temp.expire_staking_rewards(array['500'])->>'expiredCount' <> '1' then raise exception 'scope'; end if;
  if pg_temp.expire_staking_rewards(null)->>'expiredCount' <> '1' then raise exception 'cleanup'; end if;
  if pg_temp.expire_staking_rewards(null)->>'expiredCount' <> '0' then raise exception 'retry'; end if;
  if (select current_supply_wei from pg_temp.staking_pools) <> '125' then raise exception 'wrong refund'; end if;
end $test$;
select 'passed' as staking_expiry;
rollback;