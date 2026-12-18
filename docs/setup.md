# Setup e evidências

## Origem

- Toolkit: vibe-coding-toolkit, revisão `7ef68dd` (8/11/2026), prompt 12 (setup de projeto existente). Aplicado em 18/12/2026.
- Cliente: Claude (projeto "SITES" na nuvem, sessões com Git e terminal). Ferramentas de instalar no PC ficaram de fora (o Vitor preferiu não tratar disso agora).
- Regra do Vitor para este setup: Ponytail (menor mudança completa), priorizar o que já está instalado, evitar downloads, código e tokens desnecessários.
- Repositório: `fortificafixadores-05/fortifica`, branch de produção `site-multipaginas` (ponto de partida `0ac73dd`).

## Mapa dos documentos

`README.md` (uso e admin legado, mantido), `PRODUCT.md`, `AGENTS.md`, `CLAUDE.md` (só importa o AGENTS), `docs/architecture.md`, `docs/design.md`, `docs/onboarding.md`, `docs/quality.md`, este arquivo. `supabase/README.md` segue como guia do banco.

## Componentes do toolkit

| Componente | Decisão | Motivo / estado |
| --- | --- | --- |
| Instruções (AGENTS.md, CLAUDE.md) | Instalado | Curtas, com comandos e regras do negócio que valem para o código |
| Documentos do manifesto (9) | Instalado | PRODUCT, README existente, docs/* |
| Verificação de tipos | Instalado | `@astrojs/check`, `typescript`, `@types/three` como devDependencies; 27 → 0 erros |
| Comando único de verificação | Instalado | `npm run check` |
| ESLint/Biome e quality-gate do toolkit | Não aplicável agora | Ver `docs/quality.md` |
| Testes | Não aplicável agora | Ver `docs/quality.md` |
| Superpowers, Ponytail, Caveman | Equivalente | Plugins de PC não instalados; o modo Ponytail e as regras de processo estão escritos no AGENTS.md |
| RTK | Não aplicável | Proxy de comandos de máquina; sem cliente no PC |
| Context7 | Equivalente | Sem conector Context7 no projeto; usar documentação oficial (astro.build, threejs.org) |
| Graphify | Equivalente | O Vitor já mantém o grafo SEGUNDO CÉREBRO (só leitura aqui); não gerar outro |
| Memória em camadas | Reaproveitado | Memória do projeto SITES (índice curto + um arquivo por assunto) e estes docs versionados |
| Skills da Vercel (React/Next) | Não aplicável | Site é Astro, não React/Next |
| next-dev-loop, next-bundle-optimizer | Não aplicável | Não é Next.js |
| supabase-postgres-best-practices | Não instalado aqui | O SQL do banco é mantido no painel (fortifica-gestao), onde a skill foi avaliada |
| gh-fix-ci | Não aplicável | Repositório sem GitHub Actions; a Vercel faz o build |
| differential-review / revisão de segurança | Registrado | Invocação em `docs/quality.md` |
| shadcn | Não aplicável | Sem React nem shadcn |
| Sentry MCP | Não aplicável | Sem Sentry; criar conta seria custo/serviço novo |
| agent-browser / Chrome DevTools MCP | Equivalente | Playwright e Chromium já existem no ambiente da nuvem; usar para checar telas |
| Skills de artefato/criação, plugins oficiais, aia-harness | Não aplicável | Sem necessidade concreta neste repositório |
| Hooks do cliente | Não adotado | Sem necessidade; o toolkit não pede por padrão |
| Harness2 (melhoria do harness) | Registrado | Modo adaptação nativa, invocação em `docs/quality.md`; sem falha observada que justifique teste agora |
| Subagentes | Política no AGENTS.md | Só quando compensar; modelo mais leve para buscas simples |

## Verificações

| Item | Antes | Depois |
| --- | --- | --- |
| `astro check` | 27 erros (faltava o pacote e tipos do three.js) | 0 erros |
| `astro build` | ok, 696 páginas | ok, 696 páginas |
| `npm audit` | 4 moderados (css-what, build) | igual, sem correção compatível |

Correções de tipo, sem mudar comportamento: `src/data/imagens.ts` (tipo de retorno de `imgProduto`), `src/scripts/admin.ts` (`onfocusout` tipado), `src/scripts/hero3d.ts` (`sec!` dentro da função assíncrona).

## Teste do harness

- 18/12/2026, subagente novo (contexto limpo, modelo leve, só leitura) respondeu 4 perguntas sem ajuda: comando antes de entregar (`npm run check`), o que exige ok do Vitor, regra de frete/endereço e cascata do catálogo. Todas certas, achadas em AGENTS.md, PRODUCT.md e docs/architecture.md. Passou.
- Não testado: sessão realmente reiniciada do cliente (um subagente novo não prova isso).

## Repetir este setup

Rodar o prompt 12 de novo lê este arquivo, preserva o que está aqui e só atualiza o que mudou. Rever as decisões "não aplicável" se: o site virar React/Next, entrar CI no GitHub, Sentry, ou um bug que lint/teste pegaria.

## Pendências

- Ferramentas de máquina (RTK, Context7, plugins) ficam de fora enquanto o trabalho for só pela nuvem.
