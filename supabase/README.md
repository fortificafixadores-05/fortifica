# Fortifica Gestão · banco da cópia separada do CRM1

O Fortifica Gestão é uma **cópia separada** do CRM1. O CRM1 do dia a dia não é tocado.
A cópia tem só a Fortifica: sem planos de assinatura, só níveis de acesso (owner, admin, seller, viewer).

## Montar o banco (uma vez)

1. No Supabase, crie um **projeto novo** (ex.: `fortifica-gestao`). Nunca use o projeto do CRM1.
2. SQL Editor → gere `copia/01_banco.sql` com `tools/montar-sql-copia.sh` (não fica no repo) e rode.
   Ele cria todas as tabelas do CRM1 (clientes, orçamentos, pedidos, estoque, cadastros, níveis de acesso)
   e as do catálogo do site. Se encontrar tabelas do CRM, ele para sem mexer em nada.
3. Authentication → Users → Add user: crie o usuário de cada sócio.
4. Em `copia/02_empresa_e_socios.sql`, troque os dois e-mails e rode. Ele cria a empresa
   (dados do CCMEI) e liga os sócios como donos, cada um com a sua carteira.
5. Rode `copia/03_catalogo_carga.sql`: os 18 produtos, os 6 conjuntos e os contatos de hoje.
6. Na Vercel (projeto `fortifica`), crie as variáveis e faça um novo deploy:
   - `FORTIFICA_SUPABASE_URL` = URL do projeto (Settings → API)
   - `FORTIFICA_SUPABASE_ANON_KEY` = chave **publishable** (`sb_publishable_…`) ou a anon antiga (nunca a secret/service_role)
   O log do build mostra `[banco] 18 produtos e 6 conjuntos carregados`.

## Estado (09/12/2026)

- Projeto `fortifica-gestao` (São Paulo) montado: 01 rodado; empresa criada com 1 dono (o sócio entra depois rodando o 02 de novo com o e-mail dele); catálogo carregado (18 produtos, 6 conjuntos, 5 contatos).
- Variáveis na Vercel em Production e Preview (aprovado pelo Vitor em 09/12). O site oficial lê o catálogo do banco; o painel (fortifica-gestao.vercel.app, aba Site) edita e publica.

## Regerar os arquivos

- `tools/montar-sql-copia.sh /caminho/do/CRM1` → `copia/01_banco.sql` (CRM1 na ordem certa + catálogo).
- `node tools/gerar-carga-catalogo.mjs` → `copia/03_catalogo_carga.sql`.
- A migração do catálogo, separada, fica em `migrations/20261209000000_catalogo_site.sql`.

## Ordem das fontes no build do site

banco (Supabase) → planilha (Apps Script, se configurada) → `src/data/produtos.json` e `src/data/kits.ts`.
Se o banco falhar ou vier vazio, o build usa a próxima fonte: o site nunca sai sem catálogo.

## Segurança

- O site lê com a chave anon, e a RLS só mostra produtos, opções e conjuntos ativos e os contatos.
- Variantes (preço, estoque) e publicações não são públicas.
- Só owner e admin editam o catálogo; seller e viewer leem.

## Testado

Num Postgres 16 limpo, imitando o Supabase: 01 roda inteiro e recusa uma segunda vez; 03 recusa
antes do 02; 02 roda duas vezes sem duplicar; a chave anon vê 18 produtos e 6 conjuntos;
sócio (owner) edita; vendedor não edita. O build lê do banco, esconde produto inativo (e o
conjunto que depende dele) e volta para o JSON se a chave estiver errada.
