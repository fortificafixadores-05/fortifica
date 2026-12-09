-- Variantes do site = itens que existem no sistema (lista do ERP), com o código idêntico.
-- O site passa a mostrar só as combinações de bitola × comprimento × acabamento que têm variante
-- e usa o código gravado nela. Preço, NCM e estoque continuam fora do alcance do site.

-- Ligação da variante com o item do sistema (o painel já grava essa coluna em "Itens vendáveis").
alter table public.catalogo_variantes
  add column if not exists catalogo_item_id uuid references public.catalogo_itens(id) on delete set null;

-- O site (anon) lê só as colunas da combinação e do código, e só de variantes ativas de produtos ativos.
grant select (produto_id, bitola, comprimento, acabamento, codigo, ativo) on public.catalogo_variantes to anon;
drop policy if exists "site le variantes ativas" on public.catalogo_variantes;
create policy "site le variantes ativas" on public.catalogo_variantes
  for select to anon
  using (ativo and exists (select 1 from public.catalogo_produtos p where p.id = produto_id and p.ativo));

-- View do site ganha "variants": [[bitola, comprimento, acabamento, codigo], ...]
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
  p.ordem,
  coalesce((select jsonb_agg(jsonb_build_array(v.bitola, v.comprimento, v.acabamento, v.codigo) order by v.codigo)
            from public.catalogo_variantes v where v.produto_id = p.id and v.ativo), '[]'::jsonb) as "variants"
from public.catalogo_produtos p
where p.ativo;

grant select on public.catalogo_site to anon, authenticated;
