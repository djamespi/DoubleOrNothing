create table public.game_checkpoints (
    slot_hash text primary key check (slot_hash ~ '^[a-f0-9]{64}$'),
    revision bigint not null check (revision between 1 and 9007199254740991),
    snapshot jsonb not null check (
        jsonb_typeof(snapshot) = 'object'
        and snapshot ?& array['version', 'night']
        and snapshot->'version' = '1'::jsonb
        and snapshot->'night' in ('1'::jsonb, '2'::jsonb, '3'::jsonb, '4'::jsonb, '5'::jsonb)
        and octet_length(snapshot::text) <= 65536
    ),
    updated_at timestamptz not null default statement_timestamp()
);

alter table public.game_checkpoints enable row level security;
revoke all on table public.game_checkpoints from public, anon, authenticated, service_role;
grant select, insert, update on table public.game_checkpoints to service_role;

create function public.save_game_checkpoint(p_slot_hash text, p_revision bigint, p_snapshot jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
    insert into public.game_checkpoints as c (slot_hash, revision, snapshot)
    values (p_slot_hash, p_revision, p_snapshot)
    on conflict (slot_hash) do update
    set revision = excluded.revision,
        snapshot = excluded.snapshot,
        updated_at = statement_timestamp()
    where excluded.revision > c.revision;
$$;

revoke all on function public.save_game_checkpoint(text, bigint, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.save_game_checkpoint(text, bigint, jsonb) to service_role;
