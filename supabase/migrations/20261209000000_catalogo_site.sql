-- Fortifica Gestão · Fase 1: catálogo do site no banco
--
-- Roda no Supabase da cópia separada do CRM1 (depois das migrações do CRM1, que criam
-- organizations, organization_members e as funções is_org_member / is_org_admin_or_owner).
-- Sem planos de assinatura: só níveis de acesso.
--
-- Quem faz o quê:
--   anon (site, no build) ......... lê só produtos ativos, pela view catalogo_site
--   owner / admin ................. edita e publica o catálogo
--   seller / viewer ............... só lê
--
-- As medidas de norma (porca, arruela, rosca) continuam no código do site (src/three/dimensoes.ts).

-- ------------------------------------------------------------------ produtos
create table if not exists public.catalogo_produtos (
  id                 text primary key,                 -- slug estável, ex.: parafuso-a325-rp
  organization_id    uuid not null references public.organizations(id) on delete cascade,
  linha              text not null check (linha in ('parafuso', 'barra', 'porca', 'arruela')),
  nome               text not null,
  codigo_base        text not null default '',
  descricao_curta    text not null default '',
  descricao_completa text not null default '',
  imagem             text not null default '',
  info_tecnica       jsonb not null default '[]'::jsonb, -- [{label, value}]
  aplicacoes         text[] not null default '{}',
  relacionados       text[] not null default '{}',     -- ids de outros produtos
  ativo              boolean not null default true,
  ordem              integer not null default 0,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  atualizado_por     uuid references auth.users(id)
);

create index if not exists catalogo_produtos_org_idx on public.catalogo_produtos (organization_id, linha, ordem);

-- ------------------------------------------------------------------ opções (bitola, comprimento, acabamento)
create table if not exists public.catalogo_opcoes (
  id          bigint generated always as identity primary key,
  produto_id  text not null references public.catalogo_produtos(id) on delete cascade on update cascade,
  tipo        text not null check (tipo in ('bitola', 'comprimento', 'acabamento')),
  valor       text not null,
  ordem       integer not null default 0,
  unique (produto_id, tipo, valor)
);

create index if not exists catalogo_opcoes_produto_idx on public.catalogo_opcoes (produto_id, tipo, ordem);

-- ------------------------------------------------------------------ variantes (o item vendável, ponte com o CRM)
-- Fica vazia na fase 1. A regra fixa do código do item (código base + bitola + comprimento +
-- acabamento) ainda será definida; aí cada variante recebe código, NCM, preço e estoque.
create table if not exists public.catalogo_variantes (
  id           uuid primary key default gen_random_uuid(),
  produto_id   text not null references public.catalogo_produtos(id) on delete cascade on update cascade,
  bitola       text not null,
  comprimento  text not null default '',
  acabamento   text not null default '',
  codigo       text not null,
  ncm          text,
  unidade      text not null default 'PC',
  peso_kg      numeric(12, 4),
  preco        numeric(14, 4),
  ativo        boolean not null default true,
  criado_em    timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (produto_id, bitola, comprimento, acabamento),
  unique (codigo)
);

-- ------------------------------------------------------------------ conjuntos ("Monte seu conjunto")
create table if not exists public.catalogo_kits (
  id               text primary key,                   -- ex.: a325-rp
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  nome             text not null,
  parafuso_id      text not null references public.catalogo_produtos(id) on update cascade,
  arruela_id       text not null references public.catalogo_produtos(id) on update cascade,
  porca_id         text not null references public.catalogo_produtos(id) on update cascade,
  bitola_padrao    text not null default '',          -- bitola que já vem marcada
  nota             text not null default '',
  ativo            boolean not null default true,
  ordem            integer not null default 0,
  atualizado_em    timestamptz not null default now()
);

-- ------------------------------------------------------------------ contatos do site (antiga aba CONFIGURACOES)
create table if not exists public.site_config (
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  chave            text not null check (chave in ('whatsapp', 'telefone', 'email', 'instagram', 'horario')),
  valor            text not null default '',
  atualizado_em    timestamptz not null default now(),
  primary key (organization_id, chave)
);

-- ------------------------------------------------------------------ publicações
create table if not exists public.catalogo_publicacoes (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  publicado_em     timestamptz not null default now(),
  publicado_por    uuid references auth.users(id),
  resumo           jsonb not null default '{}'::jsonb, -- ex.: {"produtos": 18, "alterados": ["porca-a563"]}
  deploy           text                                -- id ou URL do deploy disparado
);

-- ------------------------------------------------------------------ atualizado_em automático
create or replace function public.catalogo_tocar()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists catalogo_produtos_tocar on public.catalogo_produtos;
create trigger catalogo_produtos_tocar before update on public.catalogo_produtos
  for each row execute function public.catalogo_tocar();
drop trigger if exists catalogo_variantes_tocar on public.catalogo_variantes;
create trigger catalogo_variantes_tocar before update on public.catalogo_variantes
  for each row execute function public.catalogo_tocar();
drop trigger if exists catalogo_kits_tocar on public.catalogo_kits;
create trigger catalogo_kits_tocar before update on public.catalogo_kits
  for each row execute function public.catalogo_tocar();
drop trigger if exists site_config_tocar on public.site_config;
create trigger site_config_tocar before update on public.site_config
  for each row execute function public.catalogo_tocar();

-- ------------------------------------------------------------------ segurança (RLS)
alter table public.catalogo_produtos    enable row level security;
alter table public.catalogo_opcoes      enable row level security;
alter table public.catalogo_variantes   enable row level security;
alter table public.catalogo_kits        enable row level security;
alter table public.site_config          enable row level security;
alter table public.catalogo_publicacoes enable row level security;

-- Permissões de tabela (a RLS abaixo decide as linhas).
grant select on public.catalogo_produtos, public.catalogo_opcoes, public.catalogo_kits, public.site_config to anon;
grant select, insert, update, delete on public.catalogo_produtos, public.catalogo_opcoes, public.catalogo_variantes,
  public.catalogo_kits, public.site_config, public.catalogo_publicacoes to authenticated;

-- Leitura pública só do que está ativo (o site lê no build com a chave anon).
drop policy if exists "site le produtos ativos" on public.catalogo_produtos;
create policy "site le produtos ativos" on public.catalogo_produtos
  for select to anon using (ativo);
drop policy if exists "site le opcoes de produtos ativos" on public.catalogo_opcoes;
create policy "site le opcoes de produtos ativos" on public.catalogo_opcoes
  for select to anon using (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and p.ativo));
drop policy if exists "site le kits ativos" on public.catalogo_kits;
create policy "site le kits ativos" on public.catalogo_kits
  for select to anon using (ativo);
drop policy if exists "site le contatos" on public.site_config;
create policy "site le contatos" on public.site_config
  for select to anon using (true);
-- Variantes (preço, estoque) e publicações não são públicas.

-- Membros da empresa leem tudo; owner/admin editam.
do $$
declare t text;
begin
  foreach t in array array['catalogo_produtos', 'catalogo_kits', 'site_config', 'catalogo_publicacoes'] loop
    execute format('drop policy if exists "membros leem" on public.%I', t);
    execute format('create policy "membros leem" on public.%I for select to authenticated using (public.is_org_member(organization_id))', t);
    execute format('drop policy if exists "admin edita" on public.%I', t);
    execute format('create policy "admin edita" on public.%I for all to authenticated using (public.is_org_admin_or_owner(organization_id)) with check (public.is_org_admin_or_owner(organization_id))', t);
  end loop;

  foreach t in array array['catalogo_opcoes', 'catalogo_variantes'] loop
    execute format('drop policy if exists "membros leem" on public.%I', t);
    execute format('create policy "membros leem" on public.%I for select to authenticated using (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and public.is_org_member(p.organization_id)))', t);
    execute format('drop policy if exists "admin edita" on public.%I', t);
    execute format('create policy "admin edita" on public.%I for all to authenticated using (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and public.is_org_admin_or_owner(p.organization_id))) with check (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and public.is_org_admin_or_owner(p.organization_id)))', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ view no formato que o site já usa
-- Mesmo formato de src/data/produtos.json, para o site não mudar nada além da origem dos dados.
create or replace view public.catalogo_site
with (security_invoker = true) as
select
  p.id,
  p.linha                as "productType",
  p.codigo_base          as "baseCode",
  p.nome                 as "name",
  p.imagem               as "image",
  p.descricao_curta      as "shortDescription",
  p.descricao_completa   as "longDescription",
  jsonb_build_object(
    'diameters', coalesce((select jsonb_agg(o.valor order by o.ordem, o.id) from public.catalogo_opcoes o where o.produto_id = p.id and o.tipo = 'bitola'), '[]'::jsonb),
    'lengths',   (select jsonb_agg(o.valor order by o.ordem, o.id) from public.catalogo_opcoes o where o.produto_id = p.id and o.tipo = 'comprimento'),
    'finishes',  coalesce((select jsonb_agg(o.valor order by o.ordem, o.id) from public.catalogo_opcoes o where o.produto_id = p.id and o.tipo = 'acabamento'), '[]'::jsonb)
  )                      as "configurableOptions",
  p.info_tecnica         as "technicalInfo",
  to_jsonb(p.aplicacoes) as "applicationsList",
  to_jsonb(p.relacionados) as "relatedProducts",
  p.ativo                as "active",
  p.ordem
from public.catalogo_produtos p
where p.ativo;

grant select on public.catalogo_site to anon, authenticated;

-- Conjuntos no formato que a home usa.
create or replace view public.catalogo_kits_site
with (security_invoker = true) as
select k.id, k.nome as rotulo, array[k.parafuso_id, k.arruela_id, k.porca_id] as ids,
       k.bitola_padrao as padrao, k.nota, k.ordem
from public.catalogo_kits k
where k.ativo;

grant select on public.catalogo_kits_site to anon, authenticated;
