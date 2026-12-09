-- Gerado por tools/gerar-carga-catalogo.mjs. Não editar à mão.
-- Carga inicial do catálogo do site no Fortifica Gestão (cópia separada do CRM1, uma empresa só).
begin;

do $$ begin
  if (select count(*) from public.organizations) <> 1 then
    raise exception 'Esperava exatamente 1 empresa em organizations; ajuste o organization_id da carga.';
  end if;
end $$;

create temporary table _org on commit drop as select id from public.organizations limit 1;

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'parafuso-inox', id, 'parafuso', 'PARAFUSO SEXTAVADO ROSCA TOTAL INOX 304', '304', 'Parafuso em aço inoxidável 304, resistente à corrosão.', 'Parafuso de aço inoxidável 304, ideal para aplicações que exigem alta resistência à corrosão, como em ambientes marinhos ou na indústria alimentícia.', 'parafuso-inox-304.png', '[{"label":"Material Base","value":"Aço Inoxidável AISI 304"},{"label":"Norma Principal","value":"DIN 933"}]'::jsonb, array['Indústria naval', 'Equipamentos alimentícios', 'Construção civil em áreas litorâneas']::text[], array['porca-inox', 'arruela-inox']::text[], true, 0 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'parafuso-inox';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('parafuso-inox', 'bitola', '1/4"', 0),
  ('parafuso-inox', 'bitola', '5/16"', 1),
  ('parafuso-inox', 'bitola', '3/8"', 2),
  ('parafuso-inox', 'bitola', '1/2"', 3),
  ('parafuso-inox', 'bitola', '5/8"', 4),
  ('parafuso-inox', 'bitola', '3/4"', 5),
  ('parafuso-inox', 'comprimento', '1"', 0),
  ('parafuso-inox', 'comprimento', '1-1/4"', 1),
  ('parafuso-inox', 'comprimento', '1-1/2"', 2),
  ('parafuso-inox', 'comprimento', '1-3/4"', 3),
  ('parafuso-inox', 'comprimento', '2"', 4),
  ('parafuso-inox', 'comprimento', '2-1/4"', 5),
  ('parafuso-inox', 'comprimento', '2-1/2"', 6),
  ('parafuso-inox', 'comprimento', '2-3/4"', 7),
  ('parafuso-inox', 'comprimento', '3"', 8),
  ('parafuso-inox', 'acabamento', 'Inox Polido', 0);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'a325-rp', id, 'parafuso', 'PARAFUSO SEXTAVADO ASTM A325 – ROSCA PARCIAL', 'A325', 'Shank liso para aplicação em cisalhamento e trabalho estrutural.', 'O parafuso sextavado ASTM A325 com rosca parcial é especificamente projetado para aplicações estruturais onde é necessário resistência superior ao cisalhamento. O shank liso permite que o parafuso trabalhe de forma otimizada em conexões por atrito, sendo fundamental em estruturas metálicas.', 'parafuso-a325-rp.png', '[{"label":"Material Base","value":"Aço médio carbono chave pesada."},{"label":"Norma Principal","value":"ASTM A325"}]'::jsonb, array['Estruturas metálicas industriais', 'Pontes e viadutos', 'Edificações comerciais', 'Torres de transmissão', 'Conexões de vigas e colunas']::text[], array['a194-2h', 'f436']::text[], true, 10 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'a325-rp';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('a325-rp', 'bitola', '1/2"', 0),
  ('a325-rp', 'bitola', '5/8"', 1),
  ('a325-rp', 'bitola', '3/4"', 2),
  ('a325-rp', 'bitola', '7/8"', 3),
  ('a325-rp', 'bitola', '1"', 4),
  ('a325-rp', 'bitola', '1-1/8"', 5),
  ('a325-rp', 'bitola', '1-1/4"', 6),
  ('a325-rp', 'bitola', '1-1/2"', 7),
  ('a325-rp', 'comprimento', '1"', 0),
  ('a325-rp', 'comprimento', '1-1/4"', 1),
  ('a325-rp', 'comprimento', '1-1/2"', 2),
  ('a325-rp', 'comprimento', '1-3/4"', 3),
  ('a325-rp', 'comprimento', '2"', 4),
  ('a325-rp', 'comprimento', '2-1/4"', 5),
  ('a325-rp', 'comprimento', '2-1/2"', 6),
  ('a325-rp', 'comprimento', '2-3/4"', 7),
  ('a325-rp', 'comprimento', '3"', 8),
  ('a325-rp', 'comprimento', '3-1/4"', 9),
  ('a325-rp', 'comprimento', '3-1/2"', 10),
  ('a325-rp', 'comprimento', '3-3/4"', 11),
  ('a325-rp', 'comprimento', '4"', 12),
  ('a325-rp', 'comprimento', '4-1/4"', 13),
  ('a325-rp', 'comprimento', '4-1/2"', 14),
  ('a325-rp', 'comprimento', '4-3/4"', 15),
  ('a325-rp', 'comprimento', '5"', 16),
  ('a325-rp', 'comprimento', '5-1/4"', 17),
  ('a325-rp', 'comprimento', '5-1/2"', 18),
  ('a325-rp', 'comprimento', '5-3/4"', 19),
  ('a325-rp', 'comprimento', '6"', 20),
  ('a325-rp', 'comprimento', '6-1/4"', 21),
  ('a325-rp', 'comprimento', '6-1/2"', 22),
  ('a325-rp', 'comprimento', '6-3/4"', 23),
  ('a325-rp', 'comprimento', '7"', 24),
  ('a325-rp', 'comprimento', '7-1/4"', 25),
  ('a325-rp', 'comprimento', '7-1/2"', 26),
  ('a325-rp', 'comprimento', '7-3/4"', 27),
  ('a325-rp', 'comprimento', '8"', 28),
  ('a325-rp', 'acabamento', 'Galvanizado a Fogo', 0),
  ('a325-rp', 'acabamento', 'Zincado Branco', 1),
  ('a325-rp', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'a325-rt', id, 'parafuso', 'PARAFUSO SEXTAVADO ASTM A325 – ROSCA TOTAL', 'A325RT', 'Alta resistência, rosca total para máxima acessório. Ideal para estruturas metálicas com carga axial elevada.', 'Parafuso estrutural de alta resistência com rosca total, conforme ASTM A325. Ideal para aplicações que exigem engajamento completo da rosca e alta capacidade de carga axial.', 'parafuso-a325-rt.png', '[{"label":"Material Base","value":"Aço médio carbono chave pesada."},{"label":"Norma Principal","value":"ASTM A325 Tipo 1"}]'::jsonb, array['Estruturas metálicas', 'Conexões com carga axial elevada', 'Equipamentos pesados']::text[], array['a194-2h', 'f436', 'a325-rp']::text[], true, 20 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'a325-rt';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('a325-rt', 'bitola', '1/2"', 0),
  ('a325-rt', 'bitola', '5/8"', 1),
  ('a325-rt', 'bitola', '3/4"', 2),
  ('a325-rt', 'bitola', '7/8"', 3),
  ('a325-rt', 'bitola', '1"', 4),
  ('a325-rt', 'bitola', '1-1/8"', 5),
  ('a325-rt', 'bitola', '1-1/4"', 6),
  ('a325-rt', 'bitola', '1-1/2"', 7),
  ('a325-rt', 'comprimento', '1"', 0),
  ('a325-rt', 'comprimento', '1-1/4"', 1),
  ('a325-rt', 'comprimento', '1-1/2"', 2),
  ('a325-rt', 'comprimento', '1-3/4"', 3),
  ('a325-rt', 'comprimento', '2"', 4),
  ('a325-rt', 'comprimento', '2-1/4"', 5),
  ('a325-rt', 'comprimento', '2-1/2"', 6),
  ('a325-rt', 'comprimento', '2-3/4"', 7),
  ('a325-rt', 'comprimento', '3"', 8),
  ('a325-rt', 'comprimento', '3-1/4"', 9),
  ('a325-rt', 'comprimento', '3-1/2"', 10),
  ('a325-rt', 'comprimento', '3-3/4"', 11),
  ('a325-rt', 'comprimento', '4"', 12),
  ('a325-rt', 'comprimento', '4-1/4"', 13),
  ('a325-rt', 'comprimento', '4-1/2"', 14),
  ('a325-rt', 'comprimento', '4-3/4"', 15),
  ('a325-rt', 'comprimento', '5"', 16),
  ('a325-rt', 'comprimento', '5-1/4"', 17),
  ('a325-rt', 'comprimento', '5-1/2"', 18),
  ('a325-rt', 'comprimento', '5-3/4"', 19),
  ('a325-rt', 'comprimento', '6"', 20),
  ('a325-rt', 'comprimento', '6-1/4"', 21),
  ('a325-rt', 'comprimento', '6-1/2"', 22),
  ('a325-rt', 'comprimento', '6-3/4"', 23),
  ('a325-rt', 'comprimento', '7"', 24),
  ('a325-rt', 'comprimento', '7-1/4"', 25),
  ('a325-rt', 'comprimento', '7-1/2"', 26),
  ('a325-rt', 'comprimento', '7-3/4"', 27),
  ('a325-rt', 'comprimento', '8"', 28),
  ('a325-rt', 'acabamento', 'Galvanizado a Fogo', 0),
  ('a325-rt', 'acabamento', 'Zincado Branco', 1),
  ('a325-rt', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'a307', id, 'parafuso', 'PARAFUSO SEXTAVADO ASTM A307', 'A307', 'Parafuso leve para fixações industriais e prediais sem exigência de alta carga. Econômico e normatizado.', 'Parafuso de aço carbono de baixa resistência, ASTM A307 Grau A, para aplicações gerais em construção e indústria que não exigem alta capacidade de carga. Uma solução econômica e normatizada.', 'parafuso-a307.png', '[{"label":"Material Base","value":"Aço baixo carbono chave leve."},{"label":"Norma Principal","value":"ASTM A307 Grau A"}]'::jsonb, array['Estruturas leves', 'Fixações gerais não estruturais', 'Montagens industriais leves']::text[], array['a563', 'a994-lisa']::text[], true, 30 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'a307';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('a307', 'bitola', '1/4"', 0),
  ('a307', 'bitola', '5/16"', 1),
  ('a307', 'bitola', '3/8"', 2),
  ('a307', 'bitola', '1/2"', 3),
  ('a307', 'bitola', '5/8"', 4),
  ('a307', 'bitola', '3/4"', 5),
  ('a307', 'bitola', '7/8"', 6),
  ('a307', 'bitola', '1"', 7),
  ('a307', 'bitola', '1-1/8"', 8),
  ('a307', 'bitola', '1-1/4"', 9),
  ('a307', 'bitola', '1-1/2"', 10),
  ('a307', 'comprimento', '1"', 0),
  ('a307', 'comprimento', '1-1/4"', 1),
  ('a307', 'comprimento', '1-1/2"', 2),
  ('a307', 'comprimento', '1-3/4"', 3),
  ('a307', 'comprimento', '2"', 4),
  ('a307', 'comprimento', '2-1/4"', 5),
  ('a307', 'comprimento', '2-1/2"', 6),
  ('a307', 'comprimento', '2-3/4"', 7),
  ('a307', 'comprimento', '3"', 8),
  ('a307', 'comprimento', '3-1/4"', 9),
  ('a307', 'comprimento', '3-1/2"', 10),
  ('a307', 'comprimento', '3-3/4"', 11),
  ('a307', 'comprimento', '4"', 12),
  ('a307', 'comprimento', '4-1/4"', 13),
  ('a307', 'comprimento', '4-1/2"', 14),
  ('a307', 'comprimento', '4-3/4"', 15),
  ('a307', 'comprimento', '5"', 16),
  ('a307', 'comprimento', '5-1/4"', 17),
  ('a307', 'comprimento', '5-1/2"', 18),
  ('a307', 'comprimento', '5-3/4"', 19),
  ('a307', 'comprimento', '6"', 20),
  ('a307', 'comprimento', '6-1/4"', 21),
  ('a307', 'comprimento', '6-1/2"', 22),
  ('a307', 'comprimento', '6-3/4"', 23),
  ('a307', 'comprimento', '7"', 24),
  ('a307', 'comprimento', '7-1/4"', 25),
  ('a307', 'comprimento', '7-1/2"', 26),
  ('a307', 'comprimento', '7-3/4"', 27),
  ('a307', 'comprimento', '8"', 28),
  ('a307', 'acabamento', 'Galvanizado a Fogo', 0),
  ('a307', 'acabamento', 'Zincado Branco', 1),
  ('a307', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'parafuso-din933-5-8', id, 'parafuso', 'PARAFUSO SEXTAVADO ROSCA INTEIRA DIN 933 5.8', '93358', 'Parafuso sextavado com rosca inteira DIN 933, classe de resistência 5.8.', 'Parafuso de aço carbono de média resistência, com rosca inteira, conforme norma DIN 933 classe 5.8. Ideal para aplicações gerais onde a rosca completa é necessária para o engajamento total.', 'parafuso-din933-58.png', '[{"label":"Material Base","value":"Aço baixo carbono"},{"label":"Norma Principal","value":"DIN 933 Classe 5.8"}]'::jsonb, array['Montagens gerais', 'Estruturas leves', 'Fixações industriais']::text[], array['porca-din934-5-8', 'arruela-din125']::text[], true, 40 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'parafuso-din933-5-8';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('parafuso-din933-5-8', 'bitola', 'M6', 0),
  ('parafuso-din933-5-8', 'bitola', 'M8', 1),
  ('parafuso-din933-5-8', 'bitola', 'M10', 2),
  ('parafuso-din933-5-8', 'bitola', 'M12', 3),
  ('parafuso-din933-5-8', 'bitola', 'M16', 4),
  ('parafuso-din933-5-8', 'bitola', 'M20', 5),
  ('parafuso-din933-5-8', 'bitola', 'M24', 6),
  ('parafuso-din933-5-8', 'bitola', 'M27', 7),
  ('parafuso-din933-5-8', 'bitola', 'M30', 8),
  ('parafuso-din933-5-8', 'bitola', 'M33', 9),
  ('parafuso-din933-5-8', 'bitola', 'M36', 10),
  ('parafuso-din933-5-8', 'comprimento', '10', 0),
  ('parafuso-din933-5-8', 'comprimento', '12', 1),
  ('parafuso-din933-5-8', 'comprimento', '16', 2),
  ('parafuso-din933-5-8', 'comprimento', '20', 3),
  ('parafuso-din933-5-8', 'comprimento', '25', 4),
  ('parafuso-din933-5-8', 'comprimento', '30', 5),
  ('parafuso-din933-5-8', 'comprimento', '35', 6),
  ('parafuso-din933-5-8', 'comprimento', '40', 7),
  ('parafuso-din933-5-8', 'comprimento', '45', 8),
  ('parafuso-din933-5-8', 'comprimento', '50', 9),
  ('parafuso-din933-5-8', 'comprimento', '55', 10),
  ('parafuso-din933-5-8', 'comprimento', '60', 11),
  ('parafuso-din933-5-8', 'comprimento', '65', 12),
  ('parafuso-din933-5-8', 'comprimento', '70', 13),
  ('parafuso-din933-5-8', 'comprimento', '75', 14),
  ('parafuso-din933-5-8', 'comprimento', '80', 15),
  ('parafuso-din933-5-8', 'comprimento', '90', 16),
  ('parafuso-din933-5-8', 'comprimento', '100', 17),
  ('parafuso-din933-5-8', 'acabamento', 'Galvanizado a Fogo', 0),
  ('parafuso-din933-5-8', 'acabamento', 'Zincado Branco', 1),
  ('parafuso-din933-5-8', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'parafuso-din933-8-8', id, 'parafuso', 'PARAFUSO SEXTAVADO ROSCA INTEIRA DIN 933 8.8', '93388', 'Parafuso sextavado com rosca inteira DIN 933, classe de resistência 8.8.', 'Parafuso de aço de alta resistência, com rosca inteira, conforme norma DIN 933 classe 8.8. Ideal para aplicações que exigem alta capacidade de carga e resistência mecânica.', 'parafuso-din933-88.png', '[{"label":"Material Base","value":"Aço médio carbono"},{"label":"Norma Principal","value":"DIN 933 Classe 8.8"}]'::jsonb, array['Máquinas e equipamentos', 'Estruturas de alta carga', 'Indústria automotiva']::text[], array['porca-din934-8-8', 'arruela-din125']::text[], true, 50 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'parafuso-din933-8-8';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('parafuso-din933-8-8', 'bitola', 'M6', 0),
  ('parafuso-din933-8-8', 'bitola', 'M8', 1),
  ('parafuso-din933-8-8', 'bitola', 'M10', 2),
  ('parafuso-din933-8-8', 'bitola', 'M12', 3),
  ('parafuso-din933-8-8', 'bitola', 'M16', 4),
  ('parafuso-din933-8-8', 'bitola', 'M20', 5),
  ('parafuso-din933-8-8', 'bitola', 'M24', 6),
  ('parafuso-din933-8-8', 'bitola', 'M27', 7),
  ('parafuso-din933-8-8', 'bitola', 'M30', 8),
  ('parafuso-din933-8-8', 'bitola', 'M33', 9),
  ('parafuso-din933-8-8', 'bitola', 'M36', 10),
  ('parafuso-din933-8-8', 'comprimento', '10', 0),
  ('parafuso-din933-8-8', 'comprimento', '12', 1),
  ('parafuso-din933-8-8', 'comprimento', '16', 2),
  ('parafuso-din933-8-8', 'comprimento', '20', 3),
  ('parafuso-din933-8-8', 'comprimento', '25', 4),
  ('parafuso-din933-8-8', 'comprimento', '30', 5),
  ('parafuso-din933-8-8', 'comprimento', '35', 6),
  ('parafuso-din933-8-8', 'comprimento', '40', 7),
  ('parafuso-din933-8-8', 'comprimento', '45', 8),
  ('parafuso-din933-8-8', 'comprimento', '50', 9),
  ('parafuso-din933-8-8', 'comprimento', '55', 10),
  ('parafuso-din933-8-8', 'comprimento', '60', 11),
  ('parafuso-din933-8-8', 'comprimento', '65', 12),
  ('parafuso-din933-8-8', 'comprimento', '70', 13),
  ('parafuso-din933-8-8', 'comprimento', '75', 14),
  ('parafuso-din933-8-8', 'comprimento', '80', 15),
  ('parafuso-din933-8-8', 'comprimento', '90', 16),
  ('parafuso-din933-8-8', 'comprimento', '100', 17),
  ('parafuso-din933-8-8', 'acabamento', 'Galvanizado a Fogo', 0),
  ('parafuso-din933-8-8', 'acabamento', 'Zincado Branco', 1),
  ('parafuso-din933-8-8', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'barra-inox', id, 'barra', 'BARRA ROSCADA INOX 304', 'B304', 'Barra roscada em aço inoxidável para máxima resistência à corrosão.', 'Barra roscada fabricada em aço inoxidável 304, com rosca total. Ideal para ancoragens, chumbadores e tirantes em ambientes agressivos.', 'barra-inox-304.png', '[{"label":"Material Base","value":"Aço Inoxidável AISI 304"},{"label":"Norma Principal","value":"Dimensional"}]'::jsonb, array['Instalações externas', 'Indústria química e petroquímica', 'Sistemas de suspensão']::text[], array['porca-inox', 'arruela-inox']::text[], true, 60 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'barra-inox';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('barra-inox', 'bitola', '1/4"', 0),
  ('barra-inox', 'bitola', '5/16"', 1),
  ('barra-inox', 'bitola', '3/8"', 2),
  ('barra-inox', 'bitola', '1/2"', 3),
  ('barra-inox', 'bitola', '5/8"', 4),
  ('barra-inox', 'bitola', '3/4"', 5),
  ('barra-inox', 'bitola', '7/8"', 6),
  ('barra-inox', 'bitola', '1"', 7),
  ('barra-inox', 'comprimento', '1 Metro', 0),
  ('barra-inox', 'comprimento', '3 Metros', 1),
  ('barra-inox', 'acabamento', 'Inox Polido', 0);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'barra-1020', id, 'barra', 'BARRA ROSCADA SAE 1010/1020', 'B', 'Barras com rosca total em aço carbono, para ancoragens, estruturas leves e tirantes.', 'Barra roscada fabricada em aço carbono SAE 1010/1020, com rosca total. Versátil para diversas aplicações como ancoragens, chumbadores, tirantes e montagens industriais diversas.', 'barra-1020.png', '[{"label":"Material Base","value":"Aço baixo carbono chave leve."},{"label":"Norma Principal","value":"SAE J429 (referência para propriedades)"}]'::jsonb, array['Ancoragens', 'Tirantes', 'Estruturas leves', 'Uso industrial geral']::text[], array['a563', 'a994-lisa']::text[], true, 70 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'barra-1020';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('barra-1020', 'bitola', '1/4"', 0),
  ('barra-1020', 'bitola', '5/16"', 1),
  ('barra-1020', 'bitola', '3/8"', 2),
  ('barra-1020', 'bitola', '1/2"', 3),
  ('barra-1020', 'bitola', '5/8"', 4),
  ('barra-1020', 'bitola', '3/4"', 5),
  ('barra-1020', 'bitola', '7/8"', 6),
  ('barra-1020', 'bitola', '1"', 7),
  ('barra-1020', 'bitola', '1-1/8"', 8),
  ('barra-1020', 'bitola', '1-1/4"', 9),
  ('barra-1020', 'bitola', '1-1/2"', 10),
  ('barra-1020', 'comprimento', '1 Metro', 0),
  ('barra-1020', 'comprimento', '3 Metros', 1),
  ('barra-1020', 'comprimento', 'Outros (consultar)', 2),
  ('barra-1020', 'acabamento', 'Galvanizado a Fogo', 0),
  ('barra-1020', 'acabamento', 'Zincado Branco', 1),
  ('barra-1020', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'barra-b7', id, 'barra', 'BARRA ROSCADA ASTM A193 B7', 'B7', 'Rosca contínua em aço liga Cr-Mo. Ideal para alta pressão, temperatura e montagens críticas.', 'Barra roscada de alta resistência em aço cromo-molibdênio (Cr-Mo), conforme ASTM A193 Grau B7. Projetada para aplicações de alta pressão e temperatura, como em vasos de pressão e flanges.', 'barra-b7.png', '[{"label":"Material Base","value":"Aço médio carbono chave pesada."},{"label":"Norma Principal","value":"ASTM A193 Grau B7"}]'::jsonb, array['Vasos de pressão', 'Flanges de tubulação', 'Equipamentos petroquímicos', 'Aplicações de alta temperatura']::text[], array['a194-2h', 'f436']::text[], true, 80 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'barra-b7';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('barra-b7', 'bitola', '1/2"', 0),
  ('barra-b7', 'bitola', '5/8"', 1),
  ('barra-b7', 'bitola', '3/4"', 2),
  ('barra-b7', 'bitola', '7/8"', 3),
  ('barra-b7', 'bitola', '1"', 4),
  ('barra-b7', 'bitola', '1-1/8"', 5),
  ('barra-b7', 'bitola', '1-1/4"', 6),
  ('barra-b7', 'bitola', '1-1/2"', 7),
  ('barra-b7', 'comprimento', '1 Metro', 0),
  ('barra-b7', 'comprimento', '3 Metros', 1),
  ('barra-b7', 'comprimento', 'Outros (consultar)', 2),
  ('barra-b7', 'acabamento', 'Galvanizado a Fogo', 0),
  ('barra-b7', 'acabamento', 'Natural (Polido)', 1);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'porca-inox', id, 'porca', 'PORCA SEXTAVADA INOX 304', '563304', 'Porca em aço inoxidável 304 para alta resistência à corrosão.', 'Porca sextavada de aço inoxidável 304, ideal para uso com parafusos e barras roscadas de inox em ambientes corrosivos.', 'porca-inox-304.png', '[{"label":"Material Base","value":"Aço Inoxidável AISI 304"},{"label":"Norma Principal","value":"DIN 934"}]'::jsonb, array['Montagens com parafusos de inox', 'Equipamentos externos', 'Indústria química']::text[], array['parafuso-inox', 'barra-inox', 'arruela-inox']::text[], true, 90 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'porca-inox';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('porca-inox', 'bitola', '1/4"', 0),
  ('porca-inox', 'bitola', '5/16"', 1),
  ('porca-inox', 'bitola', '3/8"', 2),
  ('porca-inox', 'bitola', '1/2"', 3),
  ('porca-inox', 'bitola', '5/8"', 4),
  ('porca-inox', 'bitola', '3/4"', 5),
  ('porca-inox', 'bitola', '7/8"', 6),
  ('porca-inox', 'bitola', '1"', 7),
  ('porca-inox', 'acabamento', 'Inox Polido', 0);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'a194-2h', id, 'porca', 'PORCA SEXTAVADA ASTM A194 2H', 'A1942H', 'Alta resistência, compatível com A325 e B7. Para uso estrutural e industrial pesado.', 'Porca sextavada de alta resistência, temperada e revenida, conforme ASTM A194 Grau 2H. Ideal para uso com parafusos de alta resistência como ASTM A325, A490 e barras roscadas ASTM A193 B7.', 'porca-a194-2h.png', '[{"label":"Material Base","value":"Aço médio carbono chave pesada."},{"label":"Norma Principal","value":"ASTM A194 Grau 2H"}]'::jsonb, array['Estruturas metálicas pesadas', 'Equipamentos de alta pressão', 'Flanges', 'Conjunto com parafusos A325/A490 e barras B7']::text[], array['a325-rp', 'a325-rt', 'barra-b7']::text[], true, 100 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'a194-2h';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('a194-2h', 'bitola', '3/8"', 0),
  ('a194-2h', 'bitola', '1/2"', 1),
  ('a194-2h', 'bitola', '5/8"', 2),
  ('a194-2h', 'bitola', '3/4"', 3),
  ('a194-2h', 'bitola', '7/8"', 4),
  ('a194-2h', 'bitola', '1"', 5),
  ('a194-2h', 'bitola', '1-1/8"', 6),
  ('a194-2h', 'bitola', '1-1/4"', 7),
  ('a194-2h', 'bitola', '1-1/2"', 8),
  ('a194-2h', 'acabamento', 'Galvanizado a Fogo', 0),
  ('a194-2h', 'acabamento', 'Zincado Branco', 1),
  ('a194-2h', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'a563', id, 'porca', 'PORCA SEXTAVADA ASTM A563', 'A563', 'Porca de aço carbono para uso geral.', 'Porca sextavada de aço carbono, conforme ASTM A563 Grau A. Adequada para uso geral em aplicações com parafusos de baixa e média resistência, como o ASTM A307.', 'porca-a563.png', '[{"label":"Material Base","value":"Aço baixo carbono chave leve."},{"label":"Norma Principal","value":"ASTM A563 Grau A"}]'::jsonb, array['Fixações gerais', 'Estruturas leves', 'Montagens industriais com parafusos A307']::text[], array['a307', 'barra-1020', 'a994-lisa']::text[], true, 110 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'a563';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('a563', 'bitola', '1/4"', 0),
  ('a563', 'bitola', '5/16"', 1),
  ('a563', 'bitola', '3/8"', 2),
  ('a563', 'bitola', '1/2"', 3),
  ('a563', 'bitola', '5/8"', 4),
  ('a563', 'bitola', '3/4"', 5),
  ('a563', 'bitola', '7/8"', 6),
  ('a563', 'bitola', '1"', 7),
  ('a563', 'bitola', '1-1/8"', 8),
  ('a563', 'bitola', '1-1/4"', 9),
  ('a563', 'bitola', '1-1/2"', 10),
  ('a563', 'acabamento', 'Galvanizado a Fogo', 0),
  ('a563', 'acabamento', 'Zincado Branco', 1),
  ('a563', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'porca-din934-5-8', id, 'porca', 'PORCA SEXTAVADA DIN 934 5.8', '93458', 'Porca sextavada DIN 934, classe de resistência 5.8, para uso general.', 'Porca sextavada de aço baixo carbono, conforme norma DIN 934 classe 5.8. Utilizada em conjunto com parafusos de classes de resistência correspondentes para fixações gerais.', 'porca-din934-58.png', '[{"label":"Material Base","value":"Aço baixo carbono"},{"label":"Norma Principal","value":"DIN 934 Classe 5.8"}]'::jsonb, array['Fixações leves', 'Montagens diversas', 'Uso industrial geral']::text[], array['parafuso-din933-5-8', 'arruela-din125']::text[], true, 120 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'porca-din934-5-8';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('porca-din934-5-8', 'bitola', 'M6', 0),
  ('porca-din934-5-8', 'bitola', 'M8', 1),
  ('porca-din934-5-8', 'bitola', 'M10', 2),
  ('porca-din934-5-8', 'bitola', 'M12', 3),
  ('porca-din934-5-8', 'bitola', 'M16', 4),
  ('porca-din934-5-8', 'bitola', 'M20', 5),
  ('porca-din934-5-8', 'bitola', 'M24', 6),
  ('porca-din934-5-8', 'bitola', 'M27', 7),
  ('porca-din934-5-8', 'bitola', 'M30', 8),
  ('porca-din934-5-8', 'bitola', 'M33', 9),
  ('porca-din934-5-8', 'bitola', 'M36', 10),
  ('porca-din934-5-8', 'acabamento', 'Galvanizado a Fogo', 0),
  ('porca-din934-5-8', 'acabamento', 'Zincado Branco', 1),
  ('porca-din934-5-8', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'porca-din934-8-8', id, 'porca', 'PORCA SEXTAVADA DIN 934 8.8', '93488', 'Porca sextavada DIN 934, classe de resistência 8.8, para aplicações de alta carga.', 'Porca sextavada de aço médio carbono, conforme norma DIN 934 classe 8.8. Projetada para uso com parafusos de alta resistência em aplicações que exigem maior segurança e durabilidade.', 'porca-din934-88.png', '[{"label":"Material Base","value":"Aço médio carbono"},{"label":"Norma Principal","value":"DIN 934 Classe 8.8"}]'::jsonb, array['Estruturas pesadas', 'Máquinas industriais', 'Conjuntos de alta resistência']::text[], array['parafuso-din933-8-8', 'arruela-din125']::text[], true, 130 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'porca-din934-8-8';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('porca-din934-8-8', 'bitola', 'M6', 0),
  ('porca-din934-8-8', 'bitola', 'M8', 1),
  ('porca-din934-8-8', 'bitola', 'M10', 2),
  ('porca-din934-8-8', 'bitola', 'M12', 3),
  ('porca-din934-8-8', 'bitola', 'M16', 4),
  ('porca-din934-8-8', 'bitola', 'M20', 5),
  ('porca-din934-8-8', 'bitola', 'M24', 6),
  ('porca-din934-8-8', 'bitola', 'M27', 7),
  ('porca-din934-8-8', 'bitola', 'M30', 8),
  ('porca-din934-8-8', 'bitola', 'M33', 9),
  ('porca-din934-8-8', 'bitola', 'M36', 10),
  ('porca-din934-8-8', 'acabamento', 'Galvanizado a Fogo', 0),
  ('porca-din934-8-8', 'acabamento', 'Zincado Branco', 1),
  ('porca-din934-8-8', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'arruela-inox', id, 'arruela', 'ARRUELA LISA INOX 304', '994304', 'Arruela lisa em aço inox 304 para distribuição de carga e proteção contra corrosão.', 'Arruela lisa de aço inoxidável 304, utilizada para distribuir a carga de um parafuso ou porca e para prevenir danos à superfície que está sendo fixada.', 'arruela-inox-304.png', '[{"label":"Material Base","value":"Aço Inoxidável AISI 304"},{"label":"Norma Principal","value":"DIN 125 A"}]'::jsonb, array['Montagens gerais com fixadores de inox', 'Indústria de alimentos e bebidas', 'Equipamentos médicos']::text[], array['parafuso-inox', 'porca-inox']::text[], true, 140 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'arruela-inox';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('arruela-inox', 'bitola', '1/4"', 0),
  ('arruela-inox', 'bitola', '5/16"', 1),
  ('arruela-inox', 'bitola', '3/8"', 2),
  ('arruela-inox', 'bitola', '1/2"', 3),
  ('arruela-inox', 'bitola', '5/8"', 4),
  ('arruela-inox', 'bitola', '3/4"', 5),
  ('arruela-inox', 'bitola', '7/8"', 6),
  ('arruela-inox', 'bitola', '1"', 7),
  ('arruela-inox', 'acabamento', 'Inox Polido', 0);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'f436', id, 'arruela', 'ARRUELA LISA ASTM F436', 'F436', 'Endurecida para suportar carga estrutural.', 'Arruela lisa de aço temperado, conforme ASTM F436. Projetada para uso com parafusos estruturais de alta resistência (A325, A490) para distribuir a carga e prevenir o afrouxamento em conexões críticas.', 'arruela-f436.png', '[{"label":"Material Base","value":"Aço médio carbono"},{"label":"Norma Principal","value":"ASTM F436"}]'::jsonb, array['Conexões estruturais com parafusos A325/A490', 'Juntas aparafusadas de alta performance', 'Distribuição de carga']::text[], array['a325-rp', 'a325-rt', 'a194-2h']::text[], true, 150 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'f436';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('f436', 'bitola', '3/8"', 0),
  ('f436', 'bitola', '1/2"', 1),
  ('f436', 'bitola', '5/8"', 2),
  ('f436', 'bitola', '3/4"', 3),
  ('f436', 'bitola', '7/8"', 4),
  ('f436', 'bitola', '1"', 5),
  ('f436', 'bitola', '1-1/8"', 6),
  ('f436', 'bitola', '1-1/4"', 7),
  ('f436', 'bitola', '1-1/2"', 8),
  ('f436', 'acabamento', 'Galvanizado a Fogo', 0),
  ('f436', 'acabamento', 'Zincado Branco', 1),
  ('f436', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'a994-lisa', id, 'arruela', 'ARRUELA LISA ASTM A994', 'A994L', 'Uso geral. Sem tratamento térmico. Ideal para estruturas secundárias ou aplicações de menor carga.', 'Arruela lisa de aço carbono, para uso geral. Sem tratamento térmico específico, ideal para aplicações que não exigem alta resistência ou distribuição de carga crítica. Frequentemente utilizada com parafusos ASTM A307 e porcas A563.', 'arruela-a994.png', '[{"label":"Material Base","value":"Aço baixo carbono"},{"label":"Norma Principal","value":"Dimensional (ex: ASME B18.22.1)"}]'::jsonb, array['Montagens gerais', 'Estruturas leves e secundárias', 'Mobiliário', 'Aplicações de baixa carga']::text[], array['a307', 'a563', 'barra-1020']::text[], true, 160 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'a994-lisa';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('a994-lisa', 'bitola', '1/4"', 0),
  ('a994-lisa', 'bitola', '5/16"', 1),
  ('a994-lisa', 'bitola', '3/8"', 2),
  ('a994-lisa', 'bitola', '1/2"', 3),
  ('a994-lisa', 'bitola', '5/8"', 4),
  ('a994-lisa', 'bitola', '3/4"', 5),
  ('a994-lisa', 'bitola', '7/8"', 6),
  ('a994-lisa', 'bitola', '1"', 7),
  ('a994-lisa', 'bitola', '1-1/8"', 8),
  ('a994-lisa', 'bitola', '1-1/4"', 9),
  ('a994-lisa', 'bitola', '1-1/2"', 10),
  ('a994-lisa', 'acabamento', 'Galvanizado a Fogo', 0),
  ('a994-lisa', 'acabamento', 'Zincado Branco', 1),
  ('a994-lisa', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)
select 'arruela-din125', id, 'arruela', 'ARRUELA LISA DIN 125', '125', 'Arruela lisa DIN 125 para uso geral.', 'Arruela lisa de uso geral, conforme norma DIN 125. Utilizada para distribuir a carga e proteger as superfícies em diversas aplicações de fixação.', 'arruela-din125.png', '[{"label":"Material Base","value":"Aço carbono"},{"label":"Norma Principal","value":"DIN 125"}]'::jsonb, array['Fixações gerais', 'Indústria leve', 'Construção civil']::text[], array['parafuso-din933-5-8', 'porca-din934-5-8', 'parafuso-din933-8-8', 'porca-din934-8-8']::text[], true, 170 from _org
on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;
delete from public.catalogo_opcoes where produto_id = 'arruela-din125';
insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values
  ('arruela-din125', 'bitola', 'M6', 0),
  ('arruela-din125', 'bitola', 'M8', 1),
  ('arruela-din125', 'bitola', 'M10', 2),
  ('arruela-din125', 'bitola', 'M12', 3),
  ('arruela-din125', 'bitola', 'M16', 4),
  ('arruela-din125', 'bitola', 'M20', 5),
  ('arruela-din125', 'bitola', 'M24', 6),
  ('arruela-din125', 'bitola', 'M27', 7),
  ('arruela-din125', 'bitola', 'M30', 8),
  ('arruela-din125', 'bitola', 'M33', 9),
  ('arruela-din125', 'bitola', 'M36', 10),
  ('arruela-din125', 'acabamento', 'Galvanizado a Fogo', 0),
  ('arruela-din125', 'acabamento', 'Zincado Branco', 1),
  ('arruela-din125', 'acabamento', 'Natural (Polido)', 2);

insert into public.catalogo_kits (id, organization_id, nome, parafuso_id, arruela_id, porca_id, bitola_padrao, nota, ordem)
select 'a325-rp', id, 'A325 rosca parcial', 'a325-rp', 'f436', 'a194-2h', '3/4"', 'Parafuso ASME B18.2.6, arruela ASTM F436, porca ASME B18.2.2 (pesada).', 0 from _org
on conflict (id) do update set nome = excluded.nome, parafuso_id = excluded.parafuso_id, arruela_id = excluded.arruela_id, porca_id = excluded.porca_id, bitola_padrao = excluded.bitola_padrao, nota = excluded.nota, ordem = excluded.ordem;
insert into public.catalogo_kits (id, organization_id, nome, parafuso_id, arruela_id, porca_id, bitola_padrao, nota, ordem)
select 'a325-rt', id, 'A325 rosca total', 'a325-rt', 'f436', 'a194-2h', '3/4"', 'Parafuso ASME B18.2.6, arruela ASTM F436, porca ASME B18.2.2 (pesada).', 10 from _org
on conflict (id) do update set nome = excluded.nome, parafuso_id = excluded.parafuso_id, arruela_id = excluded.arruela_id, porca_id = excluded.porca_id, bitola_padrao = excluded.bitola_padrao, nota = excluded.nota, ordem = excluded.ordem;
insert into public.catalogo_kits (id, organization_id, nome, parafuso_id, arruela_id, porca_id, bitola_padrao, nota, ordem)
select 'a307', id, 'A307', 'a307', 'a994-lisa', 'a563', '1/2"', 'Arruela ASME B18.21.1 tipo A, série larga (W); porca ASME B18.2.2.', 20 from _org
on conflict (id) do update set nome = excluded.nome, parafuso_id = excluded.parafuso_id, arruela_id = excluded.arruela_id, porca_id = excluded.porca_id, bitola_padrao = excluded.bitola_padrao, nota = excluded.nota, ordem = excluded.ordem;
insert into public.catalogo_kits (id, organization_id, nome, parafuso_id, arruela_id, porca_id, bitola_padrao, nota, ordem)
select 'din933-88', id, 'DIN 933 8.8', 'parafuso-din933-8-8', 'arruela-din125', 'porca-din934-8-8', 'M16', 'Parafuso DIN 933, arruela DIN 125 A, porca DIN 934.', 30 from _org
on conflict (id) do update set nome = excluded.nome, parafuso_id = excluded.parafuso_id, arruela_id = excluded.arruela_id, porca_id = excluded.porca_id, bitola_padrao = excluded.bitola_padrao, nota = excluded.nota, ordem = excluded.ordem;
insert into public.catalogo_kits (id, organization_id, nome, parafuso_id, arruela_id, porca_id, bitola_padrao, nota, ordem)
select 'din933-58', id, 'DIN 933 5.8', 'parafuso-din933-5-8', 'arruela-din125', 'porca-din934-5-8', 'M16', 'Parafuso DIN 933, arruela DIN 125 A, porca DIN 934.', 40 from _org
on conflict (id) do update set nome = excluded.nome, parafuso_id = excluded.parafuso_id, arruela_id = excluded.arruela_id, porca_id = excluded.porca_id, bitola_padrao = excluded.bitola_padrao, nota = excluded.nota, ordem = excluded.ordem;
insert into public.catalogo_kits (id, organization_id, nome, parafuso_id, arruela_id, porca_id, bitola_padrao, nota, ordem)
select 'inox', id, 'Inox 304', 'parafuso-inox', 'arruela-inox', 'porca-inox', '1/2"', 'Porca ASME B18.2.2. Medidas da arruela inox sob consulta.', 50 from _org
on conflict (id) do update set nome = excluded.nome, parafuso_id = excluded.parafuso_id, arruela_id = excluded.arruela_id, porca_id = excluded.porca_id, bitola_padrao = excluded.bitola_padrao, nota = excluded.nota, ordem = excluded.ordem;

insert into public.site_config (organization_id, chave, valor) select id, 'whatsapp', '5511988449534' from _org on conflict (organization_id, chave) do nothing;
insert into public.site_config (organization_id, chave, valor) select id, 'telefone', '(11) 98844-9534' from _org on conflict (organization_id, chave) do nothing;
insert into public.site_config (organization_id, chave, valor) select id, 'email', 'fortificafixadores@hotmail.com' from _org on conflict (organization_id, chave) do nothing;
insert into public.site_config (organization_id, chave, valor) select id, 'instagram', 'https://www.instagram.com/fortificafixadores' from _org on conflict (organization_id, chave) do nothing;
insert into public.site_config (organization_id, chave, valor) select id, 'horario', 'Seg a Sex, 8h às 18h' from _org on conflict (organization_id, chave) do nothing;

commit;
