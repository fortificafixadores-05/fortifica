# Preparar o ambiente

1. Node 22 e npm.
2. `npm install`
3. Opcional: para ler o catálogo real, defina no terminal as variáveis `FORTIFICA_SUPABASE_URL` e `FORTIFICA_SUPABASE_ANON_KEY` (chave pública) antes de rodar. Sem elas o build usa `src/data/`.
4. `npm run dev` e abra http://localhost:4321
5. Antes de entregar: `npm run check`.

Segredos nunca entram no repositório. Publicar é merge na branch `site-multipaginas` (a Vercel gera o site), sempre com ok do Vitor.
