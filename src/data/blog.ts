import { marked } from 'marked';
import { produtoPorId } from './catalogo';

export type PostBruto = {
  slug: string;
  titulo: string;
  resumo: string;
  conteudo: string;
  produtos: string[] | null;
  autor: string | null;
  publicado_em: string;
  atualizado_em: string | null;
};

const brutos = (typeof __BLOG_POSTS__ !== 'undefined' ? __BLOG_POSTS__ : []) as PostBruto[];

const dataBr = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

export const POSTS = brutos
  .filter((p) => p && p.slug && p.titulo)
  .map((p) => {
    const palavras = (p.conteudo || '').split(/\s+/).filter(Boolean).length;
    const itens = (p.produtos ?? []).map((id) => produtoPorId(id)).filter((x) => x !== undefined);
    // Subtítulos (##) ganham id para o índice lateral.
    const toc: { id: string; t: string }[] = [];
    const usados = new Set<string>();
    const bruto = marked.parse(p.conteudo || '', { async: false, gfm: true }) as string;
    const html = bruto.replace(/<h2>(.*?)<\/h2>/g, (_, inner: string) => {
      const t = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      let id = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'secao';
      while (usados.has(id)) id += '-2';
      usados.add(id);
      toc.push({ id, t });
      return `<h2 id="${id}">${inner}</h2>`;
    })
      // tabelas roláveis no celular
      .replace(/<table>/g, '<div class="tabela"><table>')
      .replace(/<\/table>/g, '</table></div>');
    return {
      ...p,
      url: `/blog/${p.slug}/`,
      autor: p.autor || 'Equipe Fortifica',
      data: dataBr(p.publicado_em),
      leitura: Math.max(1, Math.round(palavras / 200)),
      html,
      toc,
      itens,
      capa: itens[0]?.image ?? 'parafuso-a325-rp.png',
      normas: [...new Set(itens.map((i) => i.norma).filter((n) => n && n.length <= 18))].slice(0, 3),
    };
  })
  .sort((a, b) => b.publicado_em.localeCompare(a.publicado_em));

export type Post = (typeof POSTS)[number];
export const TEM_BLOG = POSTS.length > 0;
