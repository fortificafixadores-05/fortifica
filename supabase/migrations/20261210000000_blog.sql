-- Blog do site, editado no Fortifica Gestão (aba Blog).
--
-- Quem pode o quê:
--   anon (site, no build) ......... lê só artigos publicados, pela view blog_site
--   owner / admin ................. cria, edita, aprova e publica
--   seller / viewer ............... só lê
--
-- Fluxo: rascunho -> revisao -> publicado. O site só mostra "publicado" com data
-- de publicação até agora; o artigo aparece no ar depois de "Publicar site".

create table if not exists public.blog_posts (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  slug             text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo           text not null,
  resumo           text not null default '',          -- vira a meta description (até ~160 caracteres)
  conteudo         text not null default '',          -- Markdown
  produtos         text[] not null default '{}',      -- ids do catálogo indicados no fim do artigo (ex.: a325-rp)
  palavra_chave    text not null default '',          -- busca principal que o artigo quer atender
  status           text not null default 'rascunho' check (status in ('rascunho', 'revisao', 'publicado')),
  autor            text not null default 'Equipe Fortifica',
  publicado_em     timestamptz,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  unique (organization_id, slug)
);

create index if not exists blog_posts_org_idx on public.blog_posts (organization_id, status, publicado_em desc);

drop trigger if exists blog_posts_tocar on public.blog_posts;
create trigger blog_posts_tocar before update on public.blog_posts
  for each row execute function public.catalogo_tocar();

alter table public.blog_posts enable row level security;

grant select on public.blog_posts to anon;
grant select, insert, update, delete on public.blog_posts to authenticated;

drop policy if exists "site le artigos publicados" on public.blog_posts;
create policy "site le artigos publicados" on public.blog_posts
  for select to anon using (status = 'publicado' and publicado_em is not null and publicado_em <= now());

drop policy if exists "membros leem" on public.blog_posts;
create policy "membros leem" on public.blog_posts
  for select to authenticated using (public.is_org_member(organization_id));

drop policy if exists "admin edita" on public.blog_posts;
create policy "admin edita" on public.blog_posts
  for all to authenticated
  using (public.is_org_admin_or_owner(organization_id))
  with check (public.is_org_admin_or_owner(organization_id));

-- Formato que o site usa no build.
create or replace view public.blog_site
with (security_invoker = true) as
select slug, titulo, resumo, conteudo, produtos, autor, publicado_em, atualizado_em
from public.blog_posts
where status = 'publicado' and publicado_em is not null and publicado_em <= now();

grant select on public.blog_site to anon, authenticated;
