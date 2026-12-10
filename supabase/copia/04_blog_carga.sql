-- Artigos do blog para revisão (gerado por tools/gerar-sql-blog.mjs). Rode no SQL Editor do Supabase.
-- Entram como "revisao": não aparecem no site até alguém aprovar na aba Site > Blog do painel.
-- Rodar de novo não apaga nada. Artigo já publicado só tem a lista de produtos atualizada.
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
  ('galvanizado-a-fogo-zincado-ou-enegrecido-qual-escolher', 'Galvanizado a fogo, zincado ou enegrecido: qual acabamento escolher', 'A diferença está na camada de proteção. Veja onde usar parafuso galvanizado a fogo, zincado branco, enegrecido ou natural, e o cuidado com o A325.', 'O mesmo parafuso pode vir com acabamentos diferentes, e a escolha muda quanto tempo ele dura sem enferrujar. A regra geral é simples: **quanto mais exposto ao tempo, mais grossa precisa ser a camada de proteção.**

## Resumo rápido

| Acabamento | Como é feito | Camada típica | Onde usar |
|---|---|---|---|
| Galvanizado a fogo | Imersão em zinco derretido | Cerca de 40 a 50 µm ou mais | Área externa, estrutura exposta ao tempo |
| Zincado branco | Zinco por eletrólise (banho elétrico) | Cerca de 5 a 12 µm | Área interna ou coberta |
| Enegrecido | Oxidação química na superfície, com óleo | Película muito fina | Peças internas, máquinas, aparência escura |
| Natural (polido) | Sem revestimento | Nenhuma | Ambiente seco ou peça que vai ser pintada |
| Inox 304 | O próprio aço resiste à corrosão | Não se aplica | Umidade, litoral, indústria alimentícia |

## Galvanizado a fogo

A peça é mergulhada em zinco derretido e depois centrifugada para tirar o excesso. A camada fica grossa, fosca e acinzentada. A norma americana para fixadores galvanizados a fogo é a **ASTM F2329**, que pede uma média em torno de 2 milésimos de polegada (cerca de 50 µm) nas peças acima de 3/8".

É o acabamento certo para estrutura metálica em área aberta: galpões, coberturas, torres, passarelas.

Um detalhe importante: como a camada é grossa, **a porca galvanizada a fogo tem a rosca aberta um pouco maior** (sobremedida) para caber o zinco do parafuso. Por isso, parafuso e porca galvanizados a fogo sempre andam juntos.

## Zincado branco

O zinco é depositado por corrente elétrica, numa camada fina e brilhante. Protege bem em ambiente seco e coberto, mas dura bem menos que o galvanizado a fogo no tempo.

É o mais usado em montagens internas, mezaninos, prateleiras, equipamentos e serralheria em geral.

## Enegrecido

O enegrecido é uma oxidação controlada da superfície, que deixa a peça preta e fosca, normalmente com uma camada de óleo. **Ele protege pouco contra a ferrugem**: serve para peças internas, máquinas e quando se quer a aparência escura. Não é acabamento para área externa.

## Natural (polido)

Sem nenhum revestimento. Indicado para ambiente seco ou para peças que vão receber pintura junto com a estrutura. Guarde em local seco até a montagem.

## E o parafuso A325?

A norma do A325 (ASTM F3125) aprova dois revestimentos de zinco: o **galvanizado a fogo** (ASTM F2329) e o **galvanizado mecânico** (ASTM B695, classe 55). Outros revestimentos, como o zincado eletrolítico, só podem ser usados se o comprador e quem especifica o projeto concordarem.

Também é regra da norma que **parafuso e porca do conjunto recebam o mesmo processo de zinco**. Não misture galvanizado a fogo com zincado no mesmo conjunto.

## Como escolher em 3 perguntas

1. **A peça fica exposta à chuva?** Galvanizado a fogo.
2. **Fica em ambiente coberto e seco?** Zincado branco resolve, ou natural se for pintada.
3. **Tem umidade constante, maresia ou contato com alimento?** Inox 304.

> Em dúvida entre dois acabamentos, siga o que o projeto especifica. Se o projeto não diz, mande a aplicação para a gente que ajudamos a escolher.
', array['f436', 'a325-rp', 'a194-2h', 'barra-1020']::text[], 'parafuso galvanizado a fogo ou zincado'),
  ('barra-roscada-b7-o-que-e-e-onde-usar', 'Barra roscada B7: o que é, resistência e onde usar', 'A barra roscada ASTM A193 B7 é de aço liga cromo-molibdênio temperado, com 125 ksi de tração. Veja onde usar, a porca certa e a diferença para a barra comum.', 'A **barra roscada B7** é a barra de alta resistência mais usada na indústria. O nome vem da norma **ASTM A193, grau B7**, que foi criada para fixação de flanges e equipamentos que trabalham com pressão e temperatura alta, como tubulações de vapor, óleo e gás.

## O que é a B7

- **Material:** aço liga cromo-molibdênio, temperado e revenido.
- **Tração mínima:** 125 ksi (cerca de 860 MPa) até 2-1/2" de diâmetro.
- **Escoamento mínimo:** 105 ksi (cerca de 720 MPa) até 2-1/2".
- **Acima de 2-1/2" até 4":** os mínimos caem para 115 ksi de tração e 95 ksi de escoamento.
- **Temperatura:** mantém a resistência em serviço contínuo até cerca de 450 °C.

## B7 x barra roscada comum

| | Barra B7 (ASTM A193 B7) | Barra comum (SAE 1010/1020) |
|---|---|---|
| Aço | Liga cromo-molibdênio, temperado | Baixo carbono, sem tratamento |
| Tração | 125 ksi (cerca de 860 MPa) | Bem menor, sem classe de resistência definida |
| Uso | Flanges, equipamentos, ligações de alta carga | Suportes, tirantes leves, fixações gerais |
| Porca indicada | Sextavada pesada A194 2H | Sextavada comum |

Ou seja: as duas parecem iguais, mas a B7 aguenta várias vezes mais carga. **Nunca troque uma B7 especificada por barra comum.**

## Onde usar

- **Flanges de tubulação** industrial, o uso original da norma.
- **Fixação de equipamentos pesados**: bombas, compressores, motores, tanques.
- **Tirantes e ligações** em que o projeto pede alta resistência.
- **Chumbadores**: quando o projeto pede B7. Para chumbador de base de pilar, existe também a norma específica ASTM F1554, e o projeto diz qual usar.

## A porca e a arruela certas

A B7 trabalha com **porca sextavada pesada ASTM A194 2H**, que tem resistência compatível. Quando há arruela endurecida, a usada é a **ASTM F436**. Uma porca comum na B7 é o ponto fraco da ligação: a rosca da porca cede antes da barra.

## Acabamentos

A B7 costuma vir **natural** (escura de óleo, do tratamento térmico) ou **galvanizada a fogo**. Galvanizada, ela pede porca 2H também galvanizada a fogo, com a rosca sobremedida.

## Como pedir

Informe a **bitola** (em polegada), o **comprimento** de cada peça (ou barras de 1 metro para cortar), o **acabamento** e a quantidade. Se for conjunto, peça junto as porcas 2H e as arruelas F436 na mesma bitola.

> Os valores acima são mínimos de norma, de referência. Siga sempre o que o projeto especifica.
', array['barra-b7', 'a194-2h', 'f436', 'barra-1020']::text[], 'barra roscada b7'),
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
', array['a194-2h', 'f436', 'a325-rp']::text[], 'porca e arruela para parafuso a325')
) as v(slug, titulo, resumo, conteudo, produtos, palavra_chave)
on conflict (organization_id, slug) do update
  -- Artigo já publicado: só a lista de produtos (e a imagem de capa) acompanha o arquivo.
  set titulo = case when public.blog_posts.status = 'publicado' then public.blog_posts.titulo else excluded.titulo end,
      resumo = case when public.blog_posts.status = 'publicado' then public.blog_posts.resumo else excluded.resumo end,
      conteudo = case when public.blog_posts.status = 'publicado' then public.blog_posts.conteudo else excluded.conteudo end,
      palavra_chave = case when public.blog_posts.status = 'publicado' then public.blog_posts.palavra_chave else excluded.palavra_chave end,
      produtos = excluded.produtos;
