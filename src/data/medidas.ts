// Uma página por medida (bitola × comprimento) gerada das variantes do sistema.
// Vitor (10/12): páginas por medida para o Google, como fazem os concorrentes.
import { PRODUTOS, slugify, type ProdutoCompleto, type Variante } from './catalogo';

/** "1-1/4"" → 1.25 (polegadas). NaN se não for polegada. */
export function pol(s: string) {
  if (!/"$/.test(s)) return NaN;
  return s
    .replace('"', '')
    .split('-')
    .reduce((t, p) => t + (p.includes('/') ? Number(p.split('/')[0]) / Number(p.split('/')[1]) : Number(p)), 0);
}
const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString('pt-BR');

/** Bitola em mm, para o texto. */
export function bitolaMm(b: string) {
  if (/^M\d/i.test(b)) return `${b.slice(1)} mm`;
  const p = pol(b);
  return isFinite(p) ? `${fmt(p * 25.4)} mm` : '';
}
/** Comprimento legível e em mm. */
export function compTexto(c: string, metrico: boolean) {
  if (!c) return { curto: '', mm: '' };
  if (/metro/i.test(c)) return { curto: c.toLowerCase(), mm: `${parseFloat(c) * 1000} mm` };
  if (metrico || /^\d+$/.test(c)) return { curto: `${c} mm`, mm: `${c} mm` };
  const p = pol(c);
  return { curto: c, mm: isFinite(p) ? `${fmt(p * 25.4)} mm` : '' };
}

// ASTM F3125 grau A325 cobre só de 1/2" a 1-1/2": medida fora disso não ganha página "conforme norma".
function dentroDaNorma(p: ProdutoCompleto, bitola: string) {
  if (/a325/i.test(p.id)) {
    const v = pol(bitola);
    return v >= 0.5 && v <= 1.5;
  }
  return true;
}

export type Medida = {
  p: ProdutoCompleto;
  slug: string;
  url: string;
  bitola: string;
  comprimento: string;
  rotulo: string; // 5/8" × 2"
  variantes: Variante[]; // uma por acabamento
};

const slugMedida = (b: string, c: string) => slugify(c ? `${b} x ${/^\d+$/.test(c) ? c + 'mm' : c}` : b);

const ordemAcab = (p: ProdutoCompleto) => (v: Variante) => {
  const i = p.configurableOptions.finishes.indexOf(v[2]);
  return i < 0 ? 99 : i;
};

export const MEDIDAS: Medida[] = PRODUTOS.flatMap((p) => {
  const grupos = new Map<string, Variante[]>();
  for (const v of p.variants) {
    if (!v[0] || !dentroDaNorma(p, v[0])) continue;
    const k = `${v[0]}|${v[1] ?? ''}`;
    grupos.set(k, [...(grupos.get(k) ?? []), v]);
  }
  const ordB = p.configurableOptions.diameters;
  const ordC = p.configurableOptions.lengths ?? [];
  return [...grupos.entries()]
    .map(([k, vs]) => {
      const [bitola, comprimento] = k.split('|');
      const metrico = /^M\d/.test(bitola);
      const slug = slugMedida(bitola, comprimento);
      const c = compTexto(comprimento, metrico);
      return {
        p,
        slug,
        url: `${p.url}${slug}/`,
        bitola,
        comprimento,
        rotulo: comprimento ? `${bitola} × ${c.curto}` : bitola,
        variantes: [...vs].sort((a, b) => ordemAcab(p)(a) - ordemAcab(p)(b)),
      };
    })
    .sort((a, b) => ordB.indexOf(a.bitola) - ordB.indexOf(b.bitola) || ordC.indexOf(a.comprimento) - ordC.indexOf(b.comprimento));
});

export const medidasDo = (id: string) => MEDIDAS.filter((m) => m.p.id === id);
/** Página da mesma bitola em outro produto (porca/arruela do conjunto), se existir. */
export const medidaDe = (id: string, bitola: string, comprimento = '') =>
  MEDIDAS.find((m) => m.p.id === id && m.bitola === bitola && m.comprimento === comprimento);
