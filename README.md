# Fortifica Fixadores · site

Site multipáginas da Fortifica, feito com [Astro](https://astro.build). Publicado na Vercel.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # gera a pasta dist/
npm run check    # tipos + build: rode antes de entregar
```

Para quem vai mexer (pessoa ou IA): `AGENTS.md`, `PRODUCT.md` e a pasta `docs/`.

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `src/pages/` | Uma página por arquivo: início, empresa, produtos, orçamento, informações, contato e `/admin/` |
| `src/data/produtos.json` | Catálogo embutido (usado quando a planilha não está configurada) |
| `src/data/site.ts` | Contatos padrão (WhatsApp, telefone, e-mail) |
| `src/assets/` | Logo, fotos e imagens dos produtos |
| `apps-script/Code.gs` | Código da planilha que guarda o catálogo editado na área admin |
| `legado/index.html` | Site antigo, guardado para consulta |

## Área administrativa (`/admin/`)

Igual ao site do catálogo: o catálogo fica numa planilha do Google, a página `/admin/`
edita essa planilha com senha, e as fotos vão para uma pasta do seu Google Drive.
Depois de **Salvar e publicar**, a Vercel gera o site de novo (1 a 2 minutos).

### Configuração (uma vez só)

1. **Planilha.** Crie uma planilha nova no Google Sheets, por exemplo "Catálogo Site Fortifica".
2. **Script.** Na planilha, abra *Extensões > Apps Script*. Apague o que vier e cole todo o
   conteúdo de `apps-script/Code.gs`. Salve.
3. **Senha.** No Apps Script, vá em *Configurações do projeto* (engrenagem) >
   *Propriedades do script* > *Adicionar propriedade*:
   - `ADMIN_PASSWORD` = a senha que você vai usar para entrar no `/admin/`.
   A senha fica só aqui. Ela nunca aparece no código do site.
4. **Autorizar.** Volte ao editor, escolha a função `configurar` e clique em *Executar*.
   Aceite as permissões (planilha, Drive e acesso externo). Ela cria as abas `PRODUTOS`
   e `CONFIGURACOES` e a pasta "Fotos - Site Fortifica" no Drive.
5. **Publicar o script.** *Implantar > Nova implantação > Tipo: App da Web*.
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
   Copie o endereço que termina em `/exec`.
6. **Vercel: endereço da planilha.** No projeto da Vercel, *Settings > Environment Variables*,
   crie `FORTIFICA_PLANILHA_URL` com o endereço `/exec` (Production e Preview).
7. **Vercel: publicação automática.** *Settings > Git > Deploy Hooks*: crie um hook para a
   branch `main` e copie a URL. No Apps Script, crie a propriedade
   `VERCEL_DEPLOY_HOOK` com essa URL.
8. **Primeiro acesso.** Abra `https://SEU-SITE/admin/`, entre com a senha. Como a planilha
   está vazia, o painel carrega os produtos atuais do site: clique em **Salvar e publicar**
   para gravar tudo na planilha.

Se você mudar o `Code.gs` depois, use *Implantar > Gerenciar implantações > Editar > Nova versão*
para manter o mesmo endereço `/exec`.

### O que dá para editar

- Produtos: nome, linha, ID, código base, descrições, foto (envio direto para o Drive),
  bitolas, comprimentos, acabamentos, especificações, aplicações e produtos relacionados.
- Mostrar ou esconder um produto, mudar a ordem, duplicar, excluir e criar produtos novos.
- Contatos: WhatsApp, telefone, e-mail, Instagram e horário.

### Segurança

- A senha fica só nas propriedades do Apps Script. O login devolve um token que vale 6 horas.
- Depois de 10 senhas erradas, o login fica bloqueado por 10 minutos.
- O endereço `/exec` só mostra o catálogo público. Gravar exige o token.
- Se a planilha estiver fora do ar no momento do build, o site usa o catálogo embutido.
