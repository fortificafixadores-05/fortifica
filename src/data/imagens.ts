import type { ImageMetadata } from 'astro';

const prod = import.meta.glob<{ default: ImageMetadata }>('../assets/produtos/*.png', { eager: true });
const fotos = import.meta.glob<{ default: ImageMetadata }>('../assets/fotos/*.jpg', { eager: true });

/** Arquivos do catálogo embutido ou URL enviada pela área admin (Google Drive). */
export const imgProduto = (arquivo: string): ImageMetadata | string => {
  if (/^https?:\/\//.test(arquivo)) return arquivo;
  const m = prod[`../assets/produtos/${arquivo}`];
  if (m) return m.default;
  console.warn(`[imagens] Imagem de produto não encontrada: ${arquivo}. Usando imagem padrão.`);
  return prod['../assets/produtos/parafuso-a325-rp.png'].default;
};
export const ARQUIVOS_PRODUTO = Object.fromEntries(
  Object.entries(prod).map(([k, v]) => [k.split('/').pop()!, v.default]),
);
export const foto = (arquivo: string): ImageMetadata => fotos[`../assets/fotos/${arquivo}`].default;
