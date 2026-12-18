# Qualidade

## Verificação

| Comando | O que checa | Estado (18/12/2026) |
| --- | --- | --- |
| `npm run tipos` | Tipos do TypeScript e dos `.astro` (`astro check`) | 0 erros (antes: 27) |
| `npm run build` | Gera as ~700 páginas | ok, 696 páginas sem a fonte do banco |
| `npm run check` | Os dois acima, em sequência | ok |

Rode `npm run check` antes de entregar qualquer mudança. Ele não publica, não acessa produção e não aplica SQL.

## Decisões

- **Lint (ESLint/Biome): não adotado.** O site é quase todo `.astro` + scripts pequenos; `astro check` já pega os erros de tipo. Reavaliar se aparecer bug repetido que um linter pegaria.
- **Testes automáticos: não existem.** Não há lógica de servidor; o build já falha se uma página quebrar. Reavaliar se surgir cálculo crítico (ex.: peso, conversão de medida) com bug.
- **Tamanho de arquivo:** referência de 350 linhas. Acima disso hoje: `index.astro` (920), `produtos/[linha]/[produto].astro` (748), `cena3d.ts` (659), `admin.ts` (599), `[medida].astro` (568), `pecas.ts` (552), `blog/[slug].astro` (473), `orcamento.astro` (497), `hero3d.ts` (418), `main.ts` (385). Dividir só quando for mexer neles por outro motivo.
- **`npm audit`:** 4 alertas moderados em `css-what` (dentro do `svgo` do próprio Astro, só no build). Sem correção compatível; não usar `--force`. Rever quando o Astro atualizar.

## Revisão

- Mudança não trivial: revisar o diff por risco (catálogo/SEO, pedido de orçamento, dados do banco, acessibilidade).
- **Revisão de segurança** (sob pedido): usar o bloco "Prompt" de `docs/prompts/13-security-review.md` do vibe-coding-toolkit, revisão `7ef68dd`. Somente leitura; relatório privado, sem colar segredos. Pontos sensíveis aqui: chave pública do Supabase no navegador, função `receber_pedido_site`, admin legado com senha no Apps Script.
- **Melhoria do harness** (quando uma regra do `AGENTS.md` falhar de novo): bloco "Prompt" de `docs/prompts/15-harness-improvement.md` do mesmo toolkit, modo adaptação nativa: um caso, uma mudança mínima, comparar antes/depois.
