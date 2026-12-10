-- Blog com artigos agendados.
-- Um artigo "publicado" com data no futuro fica escondido do site (a view blog_site já filtra
-- publicado_em <= now()). Todo dia o painel (Vercel Cron /api/cron-blog) chama a função abaixo;
-- se algum artigo agendado chegou na data, o painel dispara a publicação do site.
-- Cada artigo agendado só é devolvido UMA vez, então chamar a função à toa não publica nada.

create table if not exists public.blog_publicacao_automatica (
  organization_id uuid not null,
  slug            text not null,
  publicado_em    timestamptz not null,
  disparado_em    timestamptz not null default now(),
  primary key (organization_id, slug, publicado_em)
);
alter table public.blog_publicacao_automatica enable row level security;
-- sem políticas: ninguém lê nem grava direto; só a função abaixo.

create or replace function public.blog_agendados_pendentes()
returns setof text
language sql
security definer
set search_path = public
as $$
  with novos as (
    insert into public.blog_publicacao_automatica (organization_id, slug, publicado_em)
    select p.organization_id, p.slug, p.publicado_em
    from public.blog_posts p
    where p.status = 'publicado'
      and p.publicado_em <= now()
      and p.publicado_em > now() - interval '14 days'
      and p.publicado_em > p.criado_em + interval '1 hour'   -- só os que foram agendados
    on conflict do nothing
    returning slug
  )
  select slug from novos;
$$;

revoke all on function public.blog_agendados_pendentes() from public;
grant execute on function public.blog_agendados_pendentes() to anon, authenticated;
