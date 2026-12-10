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
    return {
      ...p,
      url: `/blog/${p.slug}/`,
      autor: p.autor || 'Equipe Fortifica',
      data: dataBr(p.publicado_em),
      leitura: Math.max(1, Math.round(palavras / 200)),
      html: marked.parse(p.conteudo || '', { async: false, gfm: true }) as string,
      itens: (p.produtos ?? []).map((id) => produtoPorId(id)).filter((x) => x !== undefined),
    };
  })
  .sort((a, b) => b.publicado_em.localeCompare(a.publicado_em));

export type Post = (typeof POSTS)[number];
export const TEM_BLOG = POSTS.length > 0;
