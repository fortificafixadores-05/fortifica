-- Inox 304 em mm: parafuso DIN 933 M16, M18 e M20 e porca DIN 934 M18 (Vitor, 17/12).
-- Cria os itens no sistema (preço a preencher no painel), as variantes do site ligadas a eles e as opções.
-- Comprimentos dentro da faixa da ISO 4017/DIN 933 (M16 a partir de 30, M18 de 35, M20 de 40 mm). Pode rodar de novo.
begin;
insert into public.catalogo_itens (codigo, descricao, unidade, preco_venda, ativo, wallet_id, organization_id, owner_id)
select v.codigo, v.descricao, 'PC', 0, true, c.wallet_id, c.organization_id, c.owner_id
from (select o.id as organization_id, w.id as wallet_id, coalesce(w.owner_id, m.user_id) as owner_id
  from public.organizations o
  join lateral (select * from public.wallets w where w.organization_id = o.id order by w.created_at limit 1) w on true
  left join lateral (select user_id from public.organization_members m where m.organization_id = o.id and m.role = 'owner' limit 1) m on true
  where exists (select 1 from public.catalogo_produtos p where p.organization_id = o.id)
  limit 1) c, (values
  ('P933-M16-30-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 30 INOX 304'),
  ('P933-M16-35-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 35 INOX 304'),
  ('P933-M16-40-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 40 INOX 304'),
  ('P933-M16-45-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 45 INOX 304'),
  ('P933-M16-50-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 50 INOX 304'),
  ('P933-M16-55-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 55 INOX 304'),
  ('P933-M16-60-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 60 INOX 304'),
  ('P933-M16-65-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 65 INOX 304'),
  ('P933-M16-70-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 70 INOX 304'),
  ('P933-M16-150-I', 'PARAFUSO SX 933 ROSCA TOTAL M16 X 150 INOX 304'),
  ('P933-M18-35-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 35 INOX 304'),
  ('P933-M18-40-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 40 INOX 304'),
  ('P933-M18-45-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 45 INOX 304'),
  ('P933-M18-50-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 50 INOX 304'),
  ('P933-M18-55-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 55 INOX 304'),
  ('P933-M18-60-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 60 INOX 304'),
  ('P933-M18-65-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 65 INOX 304'),
  ('P933-M18-70-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 70 INOX 304'),
  ('P933-M18-150-I', 'PARAFUSO SX 933 ROSCA TOTAL M18 X 150 INOX 304'),
  ('P933-M20-40-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 40 INOX 304'),
  ('P933-M20-45-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 45 INOX 304'),
  ('P933-M20-50-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 50 INOX 304'),
  ('P933-M20-55-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 55 INOX 304'),
  ('P933-M20-60-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 60 INOX 304'),
  ('P933-M20-65-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 65 INOX 304'),
  ('P933-M20-70-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 70 INOX 304'),
  ('P933-M20-150-I', 'PARAFUSO SX 933 ROSCA TOTAL M20 X 150 INOX 304'),
  ('C934-M18-I', 'PORCA SX 934 INOX 304 M18')
) as v(codigo, descricao)
on conflict (wallet_id, codigo) do update set descricao = excluded.descricao, ativo = true, updated_at = now();
insert into public.catalogo_variantes (produto_id, bitola, comprimento, acabamento, codigo, catalogo_item_id, ativo)
select v.produto_id, v.bitola, v.comprimento, v.acabamento, v.codigo, (select i.id from public.catalogo_itens i where i.codigo = v.codigo and i.ativo limit 1), true
from (values
  ('parafuso-inox', 'M16', '30', 'Inox Polido', 'P933-M16-30-I'),
  ('parafuso-inox', 'M16', '35', 'Inox Polido', 'P933-M16-35-I'),
  ('parafuso-inox', 'M16', '40', 'Inox Polido', 'P933-M16-40-I'),
  ('parafuso-inox', 'M16', '45', 'Inox Polido', 'P933-M16-45-I'),
  ('parafuso-inox', 'M16', '50', 'Inox Polido', 'P933-M16-50-I'),
  ('parafuso-inox', 'M16', '55', 'Inox Polido', 'P933-M16-55-I'),
  ('parafuso-inox', 'M16', '60', 'Inox Polido', 'P933-M16-60-I'),
  ('parafuso-inox', 'M16', '65', 'Inox Polido', 'P933-M16-65-I'),
  ('parafuso-inox', 'M16', '70', 'Inox Polido', 'P933-M16-70-I'),
  ('parafuso-inox', 'M16', '150', 'Inox Polido', 'P933-M16-150-I'),
  ('parafuso-inox', 'M18', '35', 'Inox Polido', 'P933-M18-35-I'),
  ('parafuso-inox', 'M18', '40', 'Inox Polido', 'P933-M18-40-I'),
  ('parafuso-inox', 'M18', '45', 'Inox Polido', 'P933-M18-45-I'),
  ('parafuso-inox', 'M18', '50', 'Inox Polido', 'P933-M18-50-I'),
  ('parafuso-inox', 'M18', '55', 'Inox Polido', 'P933-M18-55-I'),
  ('parafuso-inox', 'M18', '60', 'Inox Polido', 'P933-M18-60-I'),
  ('parafuso-inox', 'M18', '65', 'Inox Polido', 'P933-M18-65-I'),
  ('parafuso-inox', 'M18', '70', 'Inox Polido', 'P933-M18-70-I'),
  ('parafuso-inox', 'M18', '150', 'Inox Polido', 'P933-M18-150-I'),
  ('parafuso-inox', 'M20', '40', 'Inox Polido', 'P933-M20-40-I'),
  ('parafuso-inox', 'M20', '45', 'Inox Polido', 'P933-M20-45-I'),
  ('parafuso-inox', 'M20', '50', 'Inox Polido', 'P933-M20-50-I'),
  ('parafuso-inox', 'M20', '55', 'Inox Polido', 'P933-M20-55-I'),
  ('parafuso-inox', 'M20', '60', 'Inox Polido', 'P933-M20-60-I'),
  ('parafuso-inox', 'M20', '65', 'Inox Polido', 'P933-M20-65-I'),
  ('parafuso-inox', 'M20', '70', 'Inox Polido', 'P933-M20-70-I'),
  ('parafuso-inox', 'M20', '150', 'Inox Polido', 'P933-M20-150-I'),
  ('porca-inox', 'M18', '', 'Inox Polido', 'C934-M18-I')
) as v(produto_id, bitola, comprimento, acabamento, codigo)
on conflict (produto_id, bitola, comprimento, acabamento) do update set codigo = excluded.codigo, catalogo_item_id = excluded.catalogo_item_id, ativo = true, atualizado_em = now();
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem)
values ('parafuso-inox','bitola','M16',116), ('parafuso-inox','bitola','M18',118), ('parafuso-inox','bitola','M20',120), ('porca-inox','bitola','M18',118)
on conflict (produto_id, tipo, valor) do nothing;
-- Conferência (esperado: parafuso 65, porca 11, sem_item 0)
select produto_id, count(*) as em_mm, count(*) filter (where catalogo_item_id is null) as sem_item from public.catalogo_variantes where produto_id in ('parafuso-inox','porca-inox') and bitola like 'M%' group by produto_id;
commit;
