-- Serve one widget by ID. Only published products inside its workspace qualify.
create or replace function public.read_widget(wid uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',config->>'title','disclosure',config->>'disclosure','background_color',config->>'background_color',
 'rows',coalesce((select jsonb_agg(jsonb_build_object('id',r->>'id','name',r->>'name','url',r->>'url','bio',r->>'bio','benefit',r->>'benefit',
 'features',r->>'features','note',r->>'note','tags',r->'tags','domain',r->>'domain') order by array_position(array(select jsonb_array_elements_text(config->'product_order')),r->>'id') nulls last, pos)
 from jsonb_array_elements(doc->'rows') with ordinality as products(r,pos)
 where r->'live'='true'::jsonb and (coalesce(config->>'space','')='' or (r->'spaces') ? (config->>'space'))
 and ((config->'pinned_tool_ids') ? (r->>'id') or (
 not coalesce((config->>'manual_only')::boolean,false) and
 not ((config->'excluded_tool_ids') ? (r->>'id')) and
 (config->'category_ids'='[]'::jsonb or (config->'category_ids') ?| regexp_split_to_array(r->>'cat', '\s*,\s*')) and
 (config->'tag_ids'='[]'::jsonb or (config->'tag_ids') ?| array(select jsonb_array_elements_text(r->'tags')))
 ))),'[]'::jsonb))
 from aad_private.placement join aad_private.library using(owner) where id=wid
$$;

-- Gate the new editor on the matching embed reader. On an older database,
-- an empty category filter would otherwise publish the entire workspace.
create or replace function public.get_directory_state_v2() returns jsonb
language sql security invoker set search_path='' as $$
  select public.get_directory_state()
$$;
revoke all on function public.get_directory_state_v2() from public,anon;
grant execute on function public.get_directory_state_v2() to authenticated;
