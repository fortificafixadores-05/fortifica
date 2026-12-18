# Arquitetura

Site estático gerado pelo Astro no build (Vercel). Não há servidor próprio: tudo que é dinâmico vem do banco Supabase do painel Fortifica Gestão, lido no build ou chamado pelo navegador.

## Fluxo de dados

- **Catálogo, conjuntos e contatos** (`astro.config.mjs`): no build tenta, em ordem, (1) banco do Fortifica Gestão via REST com a chave pública (`FORTIFICA_SUPABASE_URL`, `FORTIFICA_SUPABASE_ANON_KEY`), (2) planilha do Apps Script (`FORTIFICA_PLANILHA_URL`, modelo antigo), (3) arquivos de `src/data/`. Se uma fonte falha ou vem vazia, passa para a próxima: o site nunca sai com catálogo vazio.
- **Blog**: posts lidos do banco no build (`__BLOG_POSTS__`), tratados em `src/data/blog.ts`.
- **Pedido de orçamento** (`src/pages/orcamento.astro`): o navegador chama a função `receber_pedido_site` do banco e abre o WhatsApp com a lista.
- **Admin legado** (`src/pages/admin/`, `src/scripts/admin.ts`, `apps-script/Code.gs`): edição pela planilha; está sendo substituído pelo painel.

## Pastas

| Pasta | Papel |
| --- | --- |
| `src/pages/` | Rotas. Produtos: `produtos/[linha]/[produto]/[medida].astro` gera uma página por medida |
| `src/data/` | Catálogo embutido, medidas, pesos, códigos, FAQ, setores, kits |
| `src/components/`, `src/layouts/` | Cabeçalho, rodapé, cartões, layout base, analytics e aviso de cookies |
| `src/scripts/` | Interações do navegador (carrinho, admin, cenas 3D do início e do conjunto) |
| `src/three/` | Peças 3D, física e modo leve automático para máquinas fracas |
| `src/styles/` | CSS global com variáveis de cor e tipografia |
| `supabase/` | Migrações e correções SQL do banco (aplicadas à mão no Supabase, com ok do Vitor) |
| `tools/` | Geradores de SQL e renderização de peças (rodados localmente) |
| `legado/` | Site antigo, só consulta |

## Decisões

- Estático + banco do painel: o painel é a fonte da verdade do catálogo; o site não grava produtos.
- Verificação de tipos (`astro check`) entrou em 18/12/2026 como parte do `npm run check`.
