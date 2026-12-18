# Fortifica Fixadores · site

Site público da Fortifica Fixadores (parafusos, porcas, arruelas e barras roscadas para estruturas metálicas). Escopo e público: `PRODUCT.md`. Mapa do código: `docs/architecture.md`.

## Stack

Astro 7 (site estático, ~700 páginas), TypeScript, three.js nas cenas 3D, npm (`package-lock.json`), Node 22. Publicado pela Vercel a partir da branch `site-multipaginas`.

## Comandos

- Instalar: `npm install`
- Desenvolver: `npm run dev` (http://localhost:4321)
- Tipos: `npm run tipos`
- Build: `npm run build`
- Verificar tudo antes de entregar: `npm run check` (tipos + build; não publica nada)
- Lint e testes: não existem; não invente scripts (decisão em `docs/quality.md`).

## Regras de trabalho

- Leia as instruções e o código envolvido antes de mexer. Diga o que é fato observado e o que é suposição.
- Menor mudança completa (Ponytail). Reaproveite componentes, dados e dependências que já existem; não baixe pacotes nem crie código sem necessidade.
- Preserve o que já funciona: catálogo com fontes em cascata (banco → planilha → `src/data`), textos de produto que vêm do banco, SEO, acessibilidade e o modo leve do 3D.
- Rode `npm run check` antes de entregar. Se falhar por algo que já falhava, diga isso.
- Publicar (merge em `site-multipaginas`), mexer no banco de produção, Vercel, Google ou mandar mensagem para fora exige ok do Vitor.
- Textos do site: dizer "atendemos o Brasil todo", nunca prometer frete/entrega. Não destacar o endereço (só "São Paulo/SP").
- Quando mudar comportamento, comando, dados ou estrutura, atualize o documento responsável (`docs/`), sem repetir regra em vários lugares.

## Continuidade

- Pergunta de status no meio de um trabalho autorizado: responda curto e continue.
- Um bloqueio para só o que depende dele; faça o resto que é seguro.
- Não repita a mesma tentativa sem evidência nova. Ao retomar, confira arquivos, Git e resultados reais antes de confiar em anotações.
- Trabalho que atravessa sessões: deixe um resumo curto (objetivo, estado verificado, pendências, próximo passo) no PR ou na memória do projeto.

## Revisão e ajuda

- Mudança não trivial: revise o diff por risco (comportamento, SEO, dados, segurança, acessibilidade) antes de entregar.
- Revisão de segurança e melhoria do harness: ver `docs/quality.md`.
- Subagentes só quando isolar contexto ou paralelizar compensar; tarefas simples vão direto.
- Detalhes: `docs/setup.md` (ferramentas e decisões), `docs/onboarding.md` (preparar a máquina), `docs/design.md` (visual).
