import type { ImageMetadata } from 'astro';

const prod = import.meta.glob<{ default: ImageMetadata }>('../assets/produtos/*.png', { eager: true });
const fotos = import.meta.glob<{ default: ImageMetadata }>('../assets/fotos/*.jpg', { eager: true });

/** Arquivos do catálogo embutido ou URL enviada pela área admin (Google Drive). */
// Retorna ImageMetadata para o <Image>/getImage aceitar; uma URL externa passa como está
// (o Astro trata string em tempo de execução, e todas as chamadas já dão width/height).
export const imgProduto = (arquivo: string): ImageMetadata => {
  if (/^https?:\/\//.test(arquivo)) return arquivo as unknown as ImageMetadata;
  const m = prod[`../assets/produtos/${arquivo}`];
  if (m) return m.default;
  console.warn(`[imagens] Imagem de produto não encontrada: ${arquivo}. Usando imagem padrão.`);
  return prod['../assets/produtos/parafuso-a325-rp.png'].default;
};
export const ARQUIVOS_PRODUTO = Object.fromEntries(
  Object.entries(prod).map(([k, v]) => [k.split('/').pop()!, v.default]),
);
export const foto = (arquivo: string): ImageMetadata => fotos[`../assets/fotos/${arquivo}`].default;
