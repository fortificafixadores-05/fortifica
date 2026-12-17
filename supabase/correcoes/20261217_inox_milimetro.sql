-- Inox 304 em milímetro no mesmo produto do inox em polegada (Vitor, 17/12).
-- Rode no SQL Editor do Supabase (projeto fortifica-gestao) e depois clique em Publicar no painel.
-- Não muda nome de produto nem as medidas em polegada: só acrescenta as medidas em mm que já existem no sistema
-- (itens P933-...-I, C934-...-I, A304-M...-I, B304-M...-I) e ajusta a norma e o texto. Pode rodar de novo.
begin;
update public.catalogo_produtos set info_tecnica = (select jsonb_agg(case when e->>'label' = 'Norma Principal' then jsonb_set(e, '{value}', to_jsonb('ASME B18.2.1 (polegada) · DIN 933 (mm)'::text)) else e end) from jsonb_array_elements(info_tecnica) e), descricao_curta = 'Parafuso sextavado rosca total em aço inox 304, em polegada e em milímetro.', descricao_completa = 'Parafuso sextavado de aço inoxidável 304, com rosca total, em polegada (rosca UNC, medidas pela ASME B18.2.1) e em milímetro (rosca métrica, DIN 933). Indicado para aplicações que exigem resistência à corrosão, como áreas úmidas e indústria alimentícia.', atualizado_em = now() where id = 'parafuso-inox';
update public.catalogo_produtos set info_tecnica = (select jsonb_agg(case when e->>'label' = 'Norma Principal' then jsonb_set(e, '{value}', to_jsonb('ASME B18.2.2 (polegada) · DIN 934 (mm)'::text)) else e end) from jsonb_array_elements(info_tecnica) e), descricao_curta = 'Porca sextavada em aço inox 304, em polegada e em milímetro.', descricao_completa = 'Porca sextavada de aço inoxidável 304, em polegada (rosca UNC, medidas pela ASME B18.2.2) e em milímetro (rosca métrica, DIN 934), para uso com parafusos e barras roscadas de inox em ambientes corrosivos.', atualizado_em = now() where id = 'porca-inox';
update public.catalogo_produtos set info_tecnica = (select jsonb_agg(case when e->>'label' = 'Norma Principal' then jsonb_set(e, '{value}', to_jsonb('AISI 304 (polegada) · DIN 125 A (mm)'::text)) else e end) from jsonb_array_elements(info_tecnica) e), descricao_curta = 'Arruela lisa em aço inox 304, em polegada e em milímetro.', descricao_completa = 'Arruela lisa de aço inoxidável 304, em polegada e em milímetro (DIN 125 A), utilizada para distribuir a carga de um parafuso ou porca e proteger a superfície que está sendo fixada.', atualizado_em = now() where id = 'arruela-inox';
update public.catalogo_produtos set info_tecnica = (select jsonb_agg(case when e->>'label' = 'Norma Principal' then jsonb_set(e, '{value}', to_jsonb('Rosca UNC (polegada) · DIN 975 (mm)'::text)) else e end) from jsonb_array_elements(info_tecnica) e), descricao_curta = 'Barra roscada em aço inox 304, em polegada e em milímetro.', descricao_completa = 'Barra roscada de aço inoxidável 304, com rosca total, em polegada (rosca UNC) e em milímetro (rosca métrica, DIN 975). Ideal para ancoragens, chumbadores e tirantes em ambientes agressivos.', atualizado_em = now() where id = 'barra-inox';
-- Variantes em mm, ligadas ao item do sistema pelo código
insert into public.catalogo_variantes (produto_id, bitola, comprimento, acabamento, codigo, catalogo_item_id, ativo)
select v.produto_id, v.bitola, v.comprimento, v.acabamento, v.codigo, (select i.id from public.catalogo_itens i where i.codigo = v.codigo and i.ativo limit 1), true
from (values
  ('arruela-inox', 'M3', '', 'Inox Polido', 'A304-M3-I'),
  ('arruela-inox', 'M4', '', 'Inox Polido', 'A304-M4-I'),
  ('arruela-inox', 'M6', '', 'Inox Polido', 'A304-M6-I'),
  ('arruela-inox', 'M8', '', 'Inox Polido', 'A304-M8-I'),
  ('arruela-inox', 'M10', '', 'Inox Polido', 'A304-M10-I'),
  ('arruela-inox', 'M12', '', 'Inox Polido', 'A304-M12-I'),
  ('arruela-inox', 'M14', '', 'Inox Polido', 'A304-M14-I'),
  ('arruela-inox', 'M16', '', 'Inox Polido', 'A304-M16-I'),
  ('arruela-inox', 'M18', '', 'Inox Polido', 'A304-M18-I'),
  ('arruela-inox', 'M20', '', 'Inox Polido', 'A304-M20-I'),
  ('arruela-inox', 'M27', '', 'Inox Polido', 'A304-M27-I'),
  ('arruela-inox', 'M30', '', 'Inox Polido', 'A304-M30-I'),
  ('parafuso-inox', 'M4', '20', 'Inox Polido', 'P933-M4-20-I'),
  ('parafuso-inox', 'M6', '10', 'Inox Polido', 'P933-M6-10-I'),
  ('parafuso-inox', 'M6', '12', 'Inox Polido', 'P933-M6-12-I'),
  ('parafuso-inox', 'M6', '16', 'Inox Polido', 'P933-M6-16-I'),
  ('parafuso-inox', 'M6', '20', 'Inox Polido', 'P933-M6-20-I'),
  ('parafuso-inox', 'M6', '22', 'Inox Polido', 'P933-M6-22-I'),
  ('parafuso-inox', 'M6', '30', 'Inox Polido', 'P933-M6-30-I'),
  ('parafuso-inox', 'M6', '35', 'Inox Polido', 'P933-M6-35-I'),
  ('parafuso-inox', 'M6', '40', 'Inox Polido', 'P933-M6-40-I'),
  ('parafuso-inox', 'M6', '50', 'Inox Polido', 'P933-M6-50-I'),
  ('parafuso-inox', 'M8', '16', 'Inox Polido', 'P933-M8-16-I'),
  ('parafuso-inox', 'M8', '20', 'Inox Polido', 'P933-M8-20-I'),
  ('parafuso-inox', 'M8', '25', 'Inox Polido', 'P933-M8-25-I'),
  ('parafuso-inox', 'M8', '30', 'Inox Polido', 'P933-M8-30-I'),
  ('parafuso-inox', 'M8', '35', 'Inox Polido', 'P933-M8-35-I'),
  ('parafuso-inox', 'M8', '40', 'Inox Polido', 'P933-M8-40-I'),
  ('parafuso-inox', 'M8', '45', 'Inox Polido', 'P933-M8-45-I'),
  ('parafuso-inox', 'M8', '50', 'Inox Polido', 'P933-M8-50-I'),
  ('parafuso-inox', 'M8', '55', 'Inox Polido', 'P933-M8-55-I'),
  ('parafuso-inox', 'M8', '60', 'Inox Polido', 'P933-M8-60-I'),
  ('parafuso-inox', 'M10', '25', 'Inox Polido', 'P933-M10-25-I'),
  ('parafuso-inox', 'M10', '30', 'Inox Polido', 'P933-M10-30-I'),
  ('parafuso-inox', 'M10', '35', 'Inox Polido', 'P933-M10-35-I'),
  ('parafuso-inox', 'M10', '40', 'Inox Polido', 'P933-M10-40-I'),
  ('parafuso-inox', 'M10', '45', 'Inox Polido', 'P933-M10-45-I'),
  ('parafuso-inox', 'M10', '50', 'Inox Polido', 'P933-M10-50-I'),
  ('parafuso-inox', 'M10', '55', 'Inox Polido', 'P933-M10-55-I'),
  ('parafuso-inox', 'M10', '60', 'Inox Polido', 'P933-M10-60-I'),
  ('parafuso-inox', 'M10', '65', 'Inox Polido', 'P933-M10-65-I'),
  ('parafuso-inox', 'M10', '70', 'Inox Polido', 'P933-M10-70-I'),
  ('parafuso-inox', 'M12', '25', 'Inox Polido', 'P933-M12-25-I'),
  ('parafuso-inox', 'M12', '30', 'Inox Polido', 'P933-M12-30-I'),
  ('parafuso-inox', 'M12', '35', 'Inox Polido', 'P933-M12-35-I'),
  ('parafuso-inox', 'M12', '40', 'Inox Polido', 'P933-M12-40-I'),
  ('parafuso-inox', 'M12', '45', 'Inox Polido', 'P933-M12-45-I'),
  ('parafuso-inox', 'M12', '50', 'Inox Polido', 'P933-M12-50-I'),
  ('parafuso-inox', 'M12', '60', 'Inox Polido', 'P933-M12-60-I'),
  ('parafuso-inox', 'M12', '150', 'Inox Polido', 'P933-M12-150-I'),
  ('porca-inox', 'M3', '', 'Inox Polido', 'C934-M3-I'),
  ('porca-inox', 'M4', '', 'Inox Polido', 'C934-M4-I'),
  ('porca-inox', 'M5', '', 'Inox Polido', 'C934-M5-I'),
  ('porca-inox', 'M6', '', 'Inox Polido', 'C934-M6-I'),
  ('porca-inox', 'M8', '', 'Inox Polido', 'C934-M8-I'),
  ('porca-inox', 'M10', '', 'Inox Polido', 'C934-M10-I'),
  ('porca-inox', 'M12', '', 'Inox Polido', 'C934-M12-I'),
  ('porca-inox', 'M16', '', 'Inox Polido', 'C934-M16-I'),
  ('porca-inox', 'M20', '', 'Inox Polido', 'C934-M20-I'),
  ('porca-inox', 'M24', '', 'Inox Polido', 'C934-M24-I'),
  ('barra-inox', 'M6', '1 Metro', 'Inox Polido', 'B304-M6-1000-I'),
  ('barra-inox', 'M8', '1 Metro', 'Inox Polido', 'B304-M8-1000-I'),
  ('barra-inox', 'M10', '1 Metro', 'Inox Polido', 'B304-M10-1000-I'),
  ('barra-inox', 'M12', '1 Metro', 'Inox Polido', 'B304-M12-1000-I'),
  ('barra-inox', 'M16', '1 Metro', 'Inox Polido', 'B304-M16-1000-I'),
  ('barra-inox', 'M20', '1 Metro', 'Inox Polido', 'B304-M20-1000-I'),
  ('barra-inox', 'M24', '1 Metro', 'Inox Polido', 'B304-M24-1000-I')
) as v(produto_id, bitola, comprimento, acabamento, codigo)
on conflict (produto_id, bitola, comprimento, acabamento) do update set codigo = excluded.codigo, catalogo_item_id = excluded.catalogo_item_id, ativo = true, atualizado_em = now();
-- Opções (bitola e comprimento) para o painel
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem)
select distinct produto_id, 'bitola', bitola, 100 + substring(bitola from 2)::int from public.catalogo_variantes where produto_id in ('parafuso-inox','porca-inox','arruela-inox','barra-inox') and bitola like 'M%'
on conflict (produto_id, tipo, valor) do nothing;
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem)
select distinct produto_id, 'comprimento', comprimento, 1000 + comprimento::int from public.catalogo_variantes where produto_id = 'parafuso-inox' and comprimento ~ '^[0-9]+$'
on conflict (produto_id, tipo, valor) do nothing;
-- Conferência: quantas medidas em mm por produto (esperado: parafuso 38, porca 10, arruela 12, barra 7) e quantas sem item ligado (esperado 0)
select produto_id, count(*) as em_mm, count(*) filter (where catalogo_item_id is null) as sem_item from public.catalogo_variantes where produto_id in ('parafuso-inox','porca-inox','arruela-inox','barra-inox') and bitola like 'M%' group by produto_id;
commit;
