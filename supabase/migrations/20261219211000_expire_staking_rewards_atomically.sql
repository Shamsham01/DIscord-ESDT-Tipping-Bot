-- Update only rewards won by this transaction. Refund each pool in the same statement.
create or replace function public.expire_staking_rewards(p_distribution_ids text[] default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  with expired_rows as (
    update public.staking_pool_user_rewards r
    set expired = true
    from public.staking_pool_reward_distributions d
    where r.distribution_id = d.distribution_id
      and r.guild_id = d.guild_id and r.pool_id = d.pool_id
      and not r.claimed and not r.expired
      and d.distributed_at <= floor(extract(epoch from now()) * 1000)::bigint - 86400000
      and (p_distribution_ids is null or d.distribution_id = any(p_distribution_ids))
      and exists (select 1 from public.staking_pools p
                  where p.guild_id = r.guild_id and p.pool_id = r.pool_id)
    returning r.guild_id, r.pool_id, r.reward_amount_wei
  ), totals as (
    select guild_id, pool_id, sum(reward_amount_wei::numeric) amount
    from expired_rows group by guild_id, pool_id
  ), refunded as (
    update public.staking_pools p
    set current_supply_wei = (p.current_supply_wei::numeric + t.amount)::text, updated_at = now()
    from totals t where p.guild_id = t.guild_id and p.pool_id = t.pool_id
    returning p.guild_id, p.pool_id, t.amount
  )
  select jsonb_build_object(
    'expiredCount', (select count(*) from expired_rows),
    'poolsUpdated', coalesce(jsonb_agg(jsonb_build_object(
      'guildId', guild_id, 'poolId', pool_id, 'returnedWei', amount::text
    )), '[]'::jsonb)
  ) from refunded;
$$;
revoke all on function public.expire_staking_rewards(text[]) from public, anon, authenticated;
grant execute on function public.expire_staking_rewards(text[]) to service_role;
