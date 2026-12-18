-- Barra roscada SAE 1010/1020 em milímetro no mesmo card da polegada (Vitor, 18/12).
-- Rode no SQL Editor do Supabase (projeto fortifica-gestao) e depois clique em Publicar no painel.
-- Não muda o nome do produto nem as medidas em polegada. Não cria item novo nem mexe em preço:
-- liga ao card as barras DIN 975 que já existem no sistema (B975-M10/M12/M16/M20/M24/M30-1000-F e B975-M24-1000-N).
-- Norma: rosca UNC na polegada, DIN 975 (barra roscada métrica, rosca grossa) no mm. Pode rodar de novo.
begin;
update public.catalogo_produtos set
  info_tecnica = (select jsonb_agg(case when e->>'label' = 'Norma Principal' then jsonb_set(e, '{value}', to_jsonb('Rosca UNC (polegada) · DIN 975 (mm)'::text)) else e end) from jsonb_array_elements(info_tecnica) e),
  descricao_curta = 'Barras com rosca total em aço carbono, em polegada e em milímetro, para ancoragens, estruturas leves e tirantes.',
  descricao_completa = 'Barra roscada fabricada em aço carbono SAE 1010/1020, com rosca total, em polegada (rosca UNC) e em milímetro (rosca métrica, DIN 975). Versátil para diversas aplicações como ancoragens, chumbadores, tirantes e montagens industriais diversas.',
  relacionados = (select array_agg(distinct x) from unnest(relacionados || array['porca-din934-5-8','arruela-din125']) x),
  atualizado_em = now()
where id = 'barra-1020';
-- Variantes em mm, ligadas ao item do sistema pelo código
insert into public.catalogo_variantes (produto_id, bitola, comprimento, acabamento, codigo, catalogo_item_id, ativo)
select v.produto_id, v.bitola, v.comprimento, v.acabamento, v.codigo, (select i.id from public.catalogo_itens i where i.codigo = v.codigo and i.ativo limit 1), true
from (values
  ('barra-1020', 'M10', '1 Metro', 'Galvanizado a Fogo', 'B975-M10-1000-F'),
  ('barra-1020', 'M12', '1 Metro', 'Galvanizado a Fogo', 'B975-M12-1000-F'),
  ('barra-1020', 'M16', '1 Metro', 'Galvanizado a Fogo', 'B975-M16-1000-F'),
  ('barra-1020', 'M20', '1 Metro', 'Galvanizado a Fogo', 'B975-M20-1000-F'),
  ('barra-1020', 'M24', '1 Metro', 'Galvanizado a Fogo', 'B975-M24-1000-F'),
  ('barra-1020', 'M24', '1 Metro', 'Polido', 'B975-M24-1000-N'),
  ('barra-1020', 'M30', '1 Metro', 'Galvanizado a Fogo', 'B975-M30-1000-F')
) as v(produto_id, bitola, comprimento, acabamento, codigo)
on conflict (produto_id, bitola, comprimento, acabamento) do update set codigo = excluded.codigo, catalogo_item_id = excluded.catalogo_item_id, ativo = true, atualizado_em = now();
-- Opções de bitola para o painel
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem)
select distinct produto_id, 'bitola', bitola, 100 + substring(bitola from 2)::int from public.catalogo_variantes where produto_id = 'barra-1020' and bitola like 'M%'
on conflict (produto_id, tipo, valor) do nothing;
-- Conferência: esperado em_mm = 7 e sem_item = 0
select produto_id, count(*) as em_mm, count(*) filter (where catalogo_item_id is null) as sem_item from public.catalogo_variantes where produto_id = 'barra-1020' and bitola like 'M%' group by produto_id;
commit;
