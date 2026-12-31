-- New, dedicated Supabase project only. No grants on private tables.
create schema aad_private;
revoke all on schema aad_private from public, anon, authenticated;
create table aad_private.library (
 owner uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null default 0,
 doc jsonb not null default '{"rows":[],"widgets":[],"prefs":{"name":"My directory","color":"#f7f8fc","height":800,"disclosure":""}}'
);
create table aad_private.placement (
 id uuid primary key, owner uuid not null references aad_private.library on delete cascade,
 config jsonb not null
);
create index placement_owner on aad_private.placement(owner);
create table aad_private.clicks (
 owner uuid not null references aad_private.library on delete cascade,
 widget_id uuid not null, tool_id uuid not null, clicked_at timestamptz default now()
);
create index click_history on aad_private.clicks(owner,clicked_at desc);
alter table aad_private.library enable row level security;
alter table aad_private.placement enable row level security;
alter table aad_private.clicks enable row level security;

create function public.get_directory_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 if u is null then raise exception 'Login required'; end if;
 insert into aad_private.library(owner) values(u) on conflict do nothing;
 update aad_private.library set doc=doc||jsonb_build_object('spaces',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'name','My workspace')))
 where owner=u and not (doc ? 'spaces');
 select doc||jsonb_build_object('id',u,'revision',revision,'active','','events',
 coalesce((select jsonb_agg(to_jsonb(e)) from (select widget_id,tool_id,clicked_at from aad_private.clicks where owner=u order by clicked_at desc limit 50000)e),'[]'::jsonb))
 into result from aad_private.library where owner=u;
 return result;
end $$;

create function public.save_directory_state(payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); rev bigint;
begin
 if u is null or (payload->>'id')::uuid is distinct from u then raise exception 'Invalid owner'; end if;
 if jsonb_typeof(payload->'rows') is distinct from 'array' or jsonb_typeof(payload->'widgets') is distinct from 'array'
 or jsonb_typeof(payload->'spaces') is distinct from 'array' or jsonb_typeof(payload->'prefs') is distinct from 'object' then raise exception 'Incomplete library'; end if;
 update aad_private.library set revision=revision+1,doc=jsonb_build_object('rows',payload->'rows','widgets',payload->'widgets','spaces',payload->'spaces','prefs',payload->'prefs')
 where owner=u and revision=(payload->>'revision')::bigint returning revision into rev;
 if not found then raise exception 'Stale revision'; end if;
 delete from aad_private.placement where owner=u;
 insert into aad_private.placement(id,owner,config) select (w->>'id')::uuid,u,w from jsonb_array_elements(payload->'widgets') w;
 return jsonb_build_object('revision',rev);
end $$;

-- Serve one widget by ID. Only published products inside its workspace qualify.
create function public.read_widget(wid uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',config->>'title','disclosure',config->>'disclosure','background_color',config->>'background_color',
 'rows',coalesce((select jsonb_agg(jsonb_build_object('id',r->>'id','name',r->>'name','url',r->>'url','bio',r->>'bio','benefit',r->>'benefit',
 'features',r->>'features','note',r->>'note','tags',r->'tags','domain',r->>'domain') order by pos)
 from jsonb_array_elements(doc->'rows') with ordinality as products(r,pos)
 where r->'live'='true'::jsonb and (coalesce(config->>'space','')='' or (r->'spaces') ? (config->>'space'))
 and ((config->'pinned_tool_ids') ? (r->>'id') or (
 not ((config->'excluded_tool_ids') ? (r->>'id')) and
 (config->'category_ids'='[]'::jsonb or (config->'category_ids') ?| regexp_split_to_array(r->>'cat', '\s*,\s*')) and
 (config->'tag_ids'='[]'::jsonb or (config->'tag_ids') ?| array(select jsonb_array_elements_text(r->'tags')))
 ))),'[]'::jsonb))
 from aad_private.placement join aad_private.library using(owner) where id=wid
$$;

create function public.record_widget_click(wid uuid, tid uuid) returns void language sql security definer set search_path='' as $$
 insert into aad_private.clicks(owner,widget_id,tool_id)
 select owner,wid,tid from aad_private.placement where id=wid and
 exists(select from jsonb_array_elements(public.read_widget(wid)->'rows') r where r->>'id'=tid::text)
$$;
revoke all on function public.get_directory_state(),public.save_directory_state(jsonb),public.read_widget(uuid),public.record_widget_click(uuid,uuid) from public, anon, authenticated;
grant execute on function public.get_directory_state(),public.save_directory_state(jsonb) to authenticated;
grant execute on function public.read_widget(uuid),public.record_widget_click(uuid,uuid) to anon,authenticated;
