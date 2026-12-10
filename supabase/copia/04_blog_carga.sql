-- Artigos do blog para revisão (gerado por tools/gerar-sql-blog.mjs). Rode no SQL Editor do Supabase.
-- Entram como "revisao": não aparecem no site até alguém aprovar na aba Site > Blog do painel.
-- Rodar de novo não apaga nada: só atualiza artigos que ainda não foram publicados.
with _org as (select id from public.organizations limit 1)
insert into public.blog_posts (organization_id, slug, titulo, resumo, conteudo, produtos, palavra_chave, status)
select _org.id, v.slug, v.titulo, v.resumo, v.conteudo, v.produtos, v.palavra_chave, 'revisao'
from _org, (values
  ('diferenca-entre-parafuso-a325-e-a307', 'Parafuso A325 x A307: qual a diferença e quando usar cada um', 'A325 é o parafuso estrutural de alta resistência; A307 é o de uso geral. Veja resistência, bitolas, conjunto certo e quando um pode substituir o outro.', 'Na hora de pedir parafuso para estrutura metálica, as duas normas que mais aparecem no projeto são a **ASTM A325** e a **ASTM A307**. Os dois são em polegada e parecem iguais na prateleira, mas têm resistências bem diferentes e não servem para as mesmas ligações.

## Resumo rápido

| | ASTM A325 | ASTM A307 (Grau A) |
|---|---|---|
| Uso | Ligações estruturais principais | Uso geral e ligações secundárias |
| Aço | Médio carbono, temperado e revenido | Baixo carbono |
| Tração mínima | 120 ksi (cerca de 830 MPa) | 60 ksi (cerca de 415 MPa) |
| Bitolas | 1/2" a 1-1/2" | 1/4" a 4" |
| Cabeça | Sextavada pesada | Sextavada comum |
| Porca | Sextavada pesada A194 2H ou A563 DH | A563 Grau A |
| Arruela | Endurecida ASTM F436 | Arruela lisa comum |
| Pode ser protendido? | Sim | Não |

Ou seja: o A325 aguenta **cerca do dobro** da carga de tração do A307 na mesma bitola.

## ASTM A325: o parafuso estrutural

O A325 é feito de aço médio carbono com tratamento térmico (têmpera e revenimento). É o parafuso das ligações principais de estruturas metálicas: viga com pilar, emendas, contraventamentos e bases que o projetista calculou com parafuso de alta resistência.

Pontos importantes:

- **Norma atual:** desde 2016 a A325 faz parte da **ASTM F3125**, como "Grau A325". Nessa mudança, a tração mínima passou a ser de 120 ksi em todas as bitolas (antes, acima de 1" era 105 ksi).
- **Cabeça sextavada pesada**, maior que a de um parafuso comum da mesma bitola, e marcada com "A325" e o símbolo do fabricante.
- **Pode ser protendido** (apertado até uma força mínima de pré-carga), o que é exigido em ligações por atrito e em várias ligações de projeto.
- Existe com **rosca parcial**, o padrão das ligações estruturais, e com **rosca total**, quando o projeto pede.

## ASTM A307: o parafuso de uso geral

O A307 Grau A é de aço baixo carbono, sem tratamento térmico. Resiste bem a cargas moderadas e custa menos, por isso é muito usado em:

- terças, longarinas e peças secundárias;
- guarda-corpos, escadas e plataformas leves;
- fixação de equipamentos, suportes e chumbações sem exigência estrutural.

A norma também tem o **Grau B**, feito para flanges de tubulação, que não é o mesmo produto do Grau A.

## Um pode substituir o outro?

- **A307 no lugar de A325: não.** Ele tem metade da resistência e não pode ser protendido. Se o projeto pede A325, use A325.
- **A325 no lugar de A307:** em geral funciona, porque ele é mais resistente. Mas a cabeça e a porca são maiores, o custo é maior, e quem decide a troca é o responsável pelo projeto.

## Não esqueça o conjunto

O parafuso é só um terço da ligação. Com o A325, use **porca sextavada pesada A194 2H (ou A563 DH)** e **arruela endurecida F436**. Com o A307, use **porca A563 Grau A** e arruela lisa comum. Uma porca fraca num parafuso forte faz a ligação falhar pela rosca.

E o acabamento tem que ser o mesmo nas três peças: parafuso galvanizado a fogo pede porca galvanizada a fogo, que vem com a rosca sobremedida para caber a camada de zinco.

> Os valores acima são nominais, de referência. Siga sempre o que o projeto estrutural especifica.

Na dúvida sobre qual usar, mande o projeto ou a lista pelo WhatsApp que a gente ajuda a conferir.
', array['a325-rp', 'a325-rt', 'a307']::text[], 'diferença parafuso a325 e a307'),
  ('qual-porca-e-arruela-usar-com-parafuso-a325', 'Qual porca e arruela usar com parafuso A325', 'O conjunto certo para o A325 é porca sextavada pesada A194 2H ou A563 DH e arruela endurecida F436. Veja por quê, as medidas e os erros mais comuns.', 'O parafuso A325 é forte, mas a ligação só aguenta o que a peça mais fraca aguentar. Por isso, a porca e a arruela precisam ser compatíveis com ele. A combinação mais usada em estrutura metálica é:

**Parafuso A325 + porca sextavada pesada A194 2H + arruela endurecida F436.**

## Qual porca usar

A norma do parafuso (ASTM F3125, grau A325) lista as porcas aceitas. Todas são do tipo **sextavada pesada**, mais larga e mais alta que a porca comum:

| Acabamento do parafuso | Porcas aceitas |
|---|---|
| Sem revestimento (preto ou natural) | ASTM A563 graus C, D ou DH, ou ASTM A194 2H |
| Galvanizado a fogo | ASTM A563 DH ou ASTM A194 2H, galvanizada e lubrificada |

Na prática, a **A194 2H** e a **A563 DH** servem para os dois casos. A porca vem marcada na face com o grau ("2H" ou "DH").

**Não use porca A563 Grau A** com A325. Ela é a porca do parafuso de uso geral (A307) e não tem resistência para acompanhar o A325.

## Qual arruela usar

A arruela do A325 é a **ASTM F436**, de aço temperado (endurecida). Ela não amassa com a força do aperto e distribui a carga sobre a chapa. Vem marcada com "F436" e o símbolo do fabricante.

As regras de montagem de ligações estruturais (especificação RCSC) exigem a F436 em vários casos, como furo alargado ou oblongo e debaixo da peça que gira em alguns métodos de aperto. Por isso, quase todo projeto já pede o conjunto completo com F436.

## Medidas do conjunto

Medidas nominais pela ASME B18.2.2 (porca sextavada pesada) e pela ASTM F436 (arruela):

| Bitola | Chave da porca | Altura da porca | Arruela F436: furo × externo |
|---|---|---|---|
| 1/2" | 7/8" (22,2 mm) | 31/64" (12,3 mm) | 13,5 × 27,0 mm |
| 5/8" | 1-1/16" (27,0 mm) | 39/64" (15,5 mm) | 17,5 × 33,3 mm |
| 3/4" | 1-1/4" (31,8 mm) | 47/64" (18,7 mm) | 20,6 × 37,3 mm |
| 7/8" | 1-7/16" (36,5 mm) | 55/64" (21,8 mm) | 23,8 × 44,5 mm |
| 1" | 1-5/8" (41,3 mm) | 63/64" (25,0 mm) | 28,6 × 50,8 mm |

A chave da porca pesada é a mesma da cabeça do parafuso A325 na mesma bitola, então uma chave só serve para os dois lados.

## Erros comuns

- **Misturar acabamentos.** A porca galvanizada a fogo tem a rosca aberta um pouco maior para caber o zinco do parafuso. Num parafuso sem zinco ela fica folgada, e uma porca comum não entra no parafuso galvanizado.
- **Usar porca comum (não pesada).** Ela é menor e menos resistente, e não é aceita pela norma do A325.
- **Trocar a F436 por arruela lisa comum.** A arruela mole amassa, a pré-carga cai e a ligação afrouxa.
- **Reaproveitar porca e parafuso galvanizados que já foram protendidos.** A regra de montagem não permite reaproveitar conjuntos galvanizados depois de apertados.

> As medidas e combinações acima são de referência. Siga sempre o projeto estrutural.

Se quiser, a gente monta o conjunto completo por bitola e acabamento: é só usar o [orçamento do site](/produtos/) ou chamar no WhatsApp.
', array['a325-rp', 'a194-2h', 'f436']::text[], 'porca e arruela para parafuso a325')
) as v(slug, titulo, resumo, conteudo, produtos, palavra_chave)
on conflict (organization_id, slug) do update
  set titulo = excluded.titulo, resumo = excluded.resumo, conteudo = excluded.conteudo,
      produtos = excluded.produtos, palavra_chave = excluded.palavra_chave
  where public.blog_posts.status <> 'publicado';
