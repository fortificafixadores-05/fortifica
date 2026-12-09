# Fortifica Gestão · banco do catálogo (fase 1)

O catálogo do site passa a morar no Supabase da **cópia separada do CRM1** (só da Fortifica,
sem planos de assinatura, só níveis de acesso: owner, admin, seller, viewer).

## Como ligar

1. Criar o projeto no Supabase (ex.: `fortifica-gestao`) e rodar as migrações do CRM1.
2. Criar a empresa Fortifica em `organizations` e os dois sócios como `owner` em `organization_members`.
3. Rodar `migrations/20261209000000_catalogo_site.sql` (SQL Editor do Supabase).
4. Rodar `seed/catalogo_carga.sql`. Ele copia os 18 produtos, os 6 conjuntos e os contatos
   que o site tem hoje. Para gerar de novo: `node tools/gerar-carga-catalogo.mjs`.
5. Na Vercel (projeto `fortifica`), criar as variáveis:
   - `FORTIFICA_SUPABASE_URL` = URL do projeto (Settings > API)
   - `FORTIFICA_SUPABASE_ANON_KEY` = chave **anon** (nunca a service_role)
6. Novo deploy. O log do build mostra `[banco] 18 produtos e 6 conjuntos carregados`.

## Ordem das fontes no build

banco (Supabase) → planilha (Apps Script, se configurada) → `src/data/produtos.json` e `src/data/kits.ts`.
Se o banco falhar ou vier vazio, o build usa a próxima fonte; o site nunca sai sem catálogo.

## Segurança

- O site lê com a chave anon, e a RLS só deixa ver produtos, opções, conjuntos ativos e os contatos.
- Variantes (preço, estoque) e publicações não são públicas.
- Só owner e admin editam o catálogo; seller e viewer leem.

Testado localmente (Postgres 16): migração e carga rodam duas vezes sem erro, a chave anon vê
só o que está ativo, seller não consegue editar, owner consegue, e o build lê do banco,
esconde produto inativo (e o conjunto que depende dele) e cai no JSON se a chave estiver errada.
