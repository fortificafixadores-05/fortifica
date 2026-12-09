-- Pedidos de orçamento feitos no site, que entram no painel (Site > Pedidos do site).
-- O site não grava direto na tabela: chama a função receber_pedido_site, que valida,
-- limita a frequência e grava. Ninguém de fora lê nada daqui.

create table if not exists public.site_pedidos (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  criado_em        timestamptz not null default now(),
  status           text not null default 'novo' check (status in ('novo', 'em_orcamento', 'respondido', 'descartado')),
  cliente          jsonb not null,            -- {nome, empresa, cnpj, email, telefone, endereco, obs}
  itens            jsonb not null,            -- [{nome, codigo, diametro, comprimento, acabamento, qtd, obs}]
  orcamento_num    text,                      -- número do orçamento criado a partir dele
  atualizado_em    timestamptz not null default now(),
  atualizado_por   uuid references auth.users(id)
);

create index if not exists site_pedidos_org_idx on public.site_pedidos (organization_id, criado_em desc);

drop trigger if exists site_pedidos_tocar on public.site_pedidos;
create trigger site_pedidos_tocar before update on public.site_pedidos
  for each row execute function public.catalogo_tocar();

alter table public.site_pedidos enable row level security;
revoke all on public.site_pedidos from anon;
grant select, update, delete on public.site_pedidos to authenticated;

drop policy if exists "membros leem" on public.site_pedidos;
create policy "membros leem" on public.site_pedidos for select to authenticated
  using (public.is_org_member(organization_id));
drop policy if exists "membros atualizam" on public.site_pedidos;
create policy "membros atualizam" on public.site_pedidos for update to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
drop policy if exists "admin apaga" on public.site_pedidos;
create policy "admin apaga" on public.site_pedidos for delete to authenticated
  using (public.is_org_admin_or_owner(organization_id));

-- Entrada única do site. Texto curto, no máximo 60 itens, e um freio contra robôs:
-- até 5 pedidos por e-mail em 10 minutos e 60 pedidos por hora no total.
create or replace function public.receber_pedido_site(p_cliente jsonb, p_itens jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_id uuid;
  v_email text := lower(trim(coalesce(p_cliente->>'email', '')));
  v_nome text := trim(coalesce(p_cliente->>'nome', ''));
  v_tel text := trim(coalesce(p_cliente->>'telefone', ''));
  v_cliente jsonb;
  v_itens jsonb;
begin
  if jsonb_typeof(p_cliente) <> 'object' or jsonb_typeof(p_itens) <> 'array' then
    raise exception 'pedido inválido';
  end if;
  if v_nome = '' or v_tel = '' or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'preencha nome, e-mail e telefone';
  end if;
  if jsonb_array_length(p_itens) between 1 and 60 is not true then
    raise exception 'o pedido precisa ter de 1 a 60 itens';
  end if;
  if length(p_cliente::text) > 4000 or length(p_itens::text) > 30000 then
    raise exception 'pedido grande demais';
  end if;

  select organization_id into v_org from public.catalogo_produtos order by criado_em limit 1;
  if v_org is null then raise exception 'catálogo não configurado'; end if;

  if (select count(*) from public.site_pedidos where cliente->>'email' = v_email and criado_em > now() - interval '10 minutes') >= 5
     or (select count(*) from public.site_pedidos where criado_em > now() - interval '1 hour') >= 60 then
    raise exception 'muitos pedidos seguidos, tente de novo em alguns minutos';
  end if;

  v_cliente := jsonb_build_object(
    'nome', left(v_nome, 120),
    'empresa', left(trim(coalesce(p_cliente->>'empresa', '')), 120),
    'cnpj', left(trim(coalesce(p_cliente->>'cnpj', '')), 20),
    'email', left(v_email, 120),
    'telefone', left(v_tel, 30),
    'endereco', left(trim(coalesce(p_cliente->>'endereco', '')), 200),
    'obs', left(trim(coalesce(p_cliente->>'obs', '')), 1000)
  );
  select jsonb_agg(jsonb_build_object(
    'nome', left(coalesce(i->>'nome', ''), 150),
    'codigo', left(coalesce(i->>'codigo', ''), 40),
    'diametro', left(coalesce(i->>'diametro', ''), 20),
    'comprimento', left(coalesce(i->>'comprimento', ''), 20),
    'acabamento', left(coalesce(i->>'acabamento', ''), 40),
    'qtd', greatest(1, least(coalesce(nullif(regexp_replace(i->>'qtd', '[^0-9]', '', 'g'), '')::numeric, 1), 10000000)),
    'obs', left(coalesce(i->>'obs', ''), 500)
  )) into v_itens
  from jsonb_array_elements(p_itens) i;

  insert into public.site_pedidos (organization_id, cliente, itens)
  values (v_org, v_cliente, v_itens)
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.receber_pedido_site(jsonb, jsonb) from public;
grant execute on function public.receber_pedido_site(jsonb, jsonb) to anon, authenticated;

-- Itens vendáveis: liga cada variante do site ao item do CRM (catalogo_itens).
alter table public.catalogo_variantes add column if not exists catalogo_item_id uuid references public.catalogo_itens(id) on delete set null;
