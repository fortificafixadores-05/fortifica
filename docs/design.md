# Design

- Cores, raios, fontes e alturas são variáveis CSS no topo de `src/styles/` (`--bg`, `--surface`, `--text`, `--orange` #f27002 como cor da marca, `--steel`, `--radius`). Há tema escuro com as mesmas variáveis.
- Fontes locais (sem Google Fonts): Space Grotesk (títulos), Inter (texto), JetBrains Mono (medidas e códigos).
- Visual industrial com cenas 3D (three.js) de parafusos; em máquina fraca o modo leve troca o 3D por imagem. Não remover esse recurso.
- Imagens pelo `<Image>`/`getImage` do Astro (WebP, tamanhos responsivos).
- Acessibilidade: manter textos alternativos, foco visível, contraste e botões com nome. Revisar ao mudar componentes.
