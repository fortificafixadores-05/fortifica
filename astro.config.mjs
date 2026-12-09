import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// De onde vem o catálogo, em ordem:
//   1. Banco do Fortifica Gestão (Supabase), se FORTIFICA_SUPABASE_URL e FORTIFICA_SUPABASE_ANON_KEY existirem.
//   2. Planilha do Apps Script, se FORTIFICA_PLANILHA_URL existir (modelo antigo, sai na fase 2).
//   3. src/data/produtos.json, src/data/kits.ts e os contatos de src/data/site.ts.
// Se uma fonte falhar ou vier vazia, o build passa para a próxima: o site nunca sai com catálogo vazio.
const PLANILHA_URL = process.env.FORTIFICA_PLANILHA_URL || '';
const SUPABASE_URL = (process.env.FORTIFICA_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON = process.env.FORTIFICA_SUPABASE_ANON_KEY || '';

async function lerSupabase() {
  const vazio = { produtos: [], configuracoes: {}, kits: [] };
  if (!SUPABASE_URL || !SUPABASE_ANON) return vazio;
  const get = async (caminho) => {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`${caminho}: HTTP ${res.status}`);
    return res.json();
  };
  try {
    const [produtos, kits, config] = await Promise.all([
      get('catalogo_site?select=*&order=ordem.asc,id.asc'),
      get('catalogo_kits_site?select=*&order=ordem.asc,id.asc'),
      get('site_config?select=chave,valor'),
    ]);
    const configuracoes = Object.fromEntries(config.map((c) => [c.chave, c.valor]));
    console.log(`[banco] ${produtos.length} produtos e ${kits.length} conjuntos carregados do Fortifica Gestão.`);
    return { produtos, configuracoes, kits };
  } catch (err) {
    console.warn(`[banco] Não consegui ler o banco (${err.message}). Tentando a próxima fonte.`);
    return vazio;
  }
}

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

// Artigos do blog (aba Blog do Fortifica Gestão). Sem banco ou com erro, o blog sai vazio
// e o link "Blog" some do menu: o resto do site não depende disso.
async function lerBlog() {
  // Só para testar o layout no computador: FORTIFICA_BLOG_ARQUIVO=arquivo.json npm run build
  if (process.env.FORTIFICA_BLOG_ARQUIVO) {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(process.env.FORTIFICA_BLOG_ARQUIVO, 'utf8'));
  }
  if (!SUPABASE_URL || !SUPABASE_ANON) return [];
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/blog_site?select=*&order=publicado_em.desc`, {
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const posts = await res.json();
    console.log(`[blog] ${posts.length} artigos publicados.`);
    return posts;
  } catch (err) {
    console.warn(`[blog] Não consegui ler os artigos (${err.message}). Blog sai vazio.`);
    return [];
  }
}

const banco = await lerSupabase();
const blog = await lerBlog();
const catalogo = banco.produtos.length ? banco : { ...(await lerPlanilha()), kits: [] };

export default defineConfig({
  site: 'https://fortificafixadores.com.br',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => !page.includes('/admin/') })],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  image: { domains: ['lh3.googleusercontent.com'] },
  vite: {
    define: {
      __PLANILHA_PRODUTOS__: JSON.stringify(catalogo.produtos),
      __PLANILHA_CONFIG__: JSON.stringify(catalogo.configuracoes),
      __PLANILHA_URL__: JSON.stringify(PLANILHA_URL),
      __CATALOGO_KITS__: JSON.stringify(catalogo.kits),
      __BLOG_POSTS__: JSON.stringify(blog),
      // Endereço e chave pública do banco: o orçamento do site entra no painel (função receber_pedido_site).
      __BANCO_URL__: JSON.stringify(SUPABASE_URL),
      __BANCO_CHAVE__: JSON.stringify(SUPABASE_ANON),
    },
  },
});
