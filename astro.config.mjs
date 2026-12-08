import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Catálogo editável: se FORTIFICA_PLANILHA_URL estiver definida (URL /exec do Apps Script),
// o build lê produtos e configurações da planilha. Sem ela, ou se a planilha falhar,
// o site usa src/data/produtos.json e os contatos de src/data/site.ts.
const PLANILHA_URL = process.env.FORTIFICA_PLANILHA_URL || '';

async function lerPlanilha() {
  if (!PLANILHA_URL) return { produtos: [], configuracoes: {} };
  try {
    const res = await fetch(PLANILHA_URL, { redirect: 'follow', signal: AbortSignal.timeout(20000) });
    const json = await res.json();
    if (json.status !== 'sucesso') throw new Error(json.mensagem || 'resposta inválida');
    const produtos = Array.isArray(json.produtos) ? json.produtos : [];
    console.log(`[planilha] ${produtos.length} produtos carregados da planilha.`);
    return { produtos, configuracoes: json.configuracoes || {} };
  } catch (err) {
    console.warn(`[planilha] Não consegui ler a planilha (${err.message}). Usando o catálogo embutido.`);
    return { produtos: [], configuracoes: {} };
  }
}

const planilha = await lerPlanilha();

export default defineConfig({
  site: 'https://fortificafixadores.com.br',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/admin/') })],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  image: { domains: ['lh3.googleusercontent.com'] },
  vite: {
    define: {
      __PLANILHA_PRODUTOS__: JSON.stringify(planilha.produtos),
      __PLANILHA_CONFIG__: JSON.stringify(planilha.configuracoes),
      __PLANILHA_URL__: JSON.stringify(PLANILHA_URL),
    },
  },
});
