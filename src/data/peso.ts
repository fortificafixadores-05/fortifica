// Peso aproximado de cada peça, calculado pela geometria da norma (aço 7,85 g/cm³, inox 7,93).
// Conferido em 10/12 contra a tabela de pesos de um fabricante: 0–4% em parafusos e barras, ~2% em porcas e arruelas DIN.
// Peso do aço sem acabamento (galvanizado a fogo soma cerca de 2 a 4%).
import { dimensoes } from '../three/dimensoes';

const IN = 25.4;
const pol = (t: string) => {
  const m = t.replace(/["”]/g, '').trim().match(/^(\d+)?(?:[- ]?(\d+)\/(\d+))?$/);
  if (!m) return NaN;
  return (m[1] ? Number(m[1]) : 0) + (m[2] ? Number(m[2]) / Number(m[3]) : 0);
};
const k = (n: number) => String(n);

// fios por polegada, série UNC
const UNC: Record<string, number> = {
  [k(3 / 16)]: 24, [k(1 / 4)]: 20, [k(5 / 16)]: 18, [k(3 / 8)]: 16, [k(7 / 16)]: 14, [k(1 / 2)]: 13, [k(9 / 16)]: 12, [k(5 / 8)]: 11,
  [k(3 / 4)]: 10, [k(7 / 8)]: 9, '1': 8, [k(1.125)]: 7, [k(1.25)]: 7, [k(1.375)]: 6, [k(1.5)]: 6, [k(1.625)]: 5.5, [k(1.75)]: 5, '2': 4.5, [k(2.25)]: 4.5, [k(2.5)]: 4,
};
// passo normal métrico (mm)
const PASSO: Record<number, number> = {
  3: 0.5, 4: 0.7, 5: 0.8, 6: 1, 8: 1.25, 10: 1.5, 12: 1.75, 14: 2, 16: 2, 18: 2.5, 20: 2.5, 22: 2.5, 24: 3, 27: 3, 30: 3.5, 33: 3.5,
  36: 4, 39: 4, 42: 4.5, 45: 4.5, 48: 5,
};
// ASME B18.2.1, parafuso sextavado: bitola → [chave, altura da cabeça] em polegadas
const HEX: Record<string, [number, number]> = {
  [k(1 / 4)]: [7 / 16, 11 / 64], [k(5 / 16)]: [1 / 2, 7 / 32], [k(3 / 8)]: [9 / 16, 1 / 4], [k(7 / 16)]: [5 / 8, 19 / 64],
  [k(1 / 2)]: [3 / 4, 11 / 32], [k(9 / 16)]: [13 / 16, 3 / 8], [k(5 / 8)]: [15 / 16, 27 / 64], [k(3 / 4)]: [1.125, 1 / 2],
  [k(7 / 8)]: [1 + 5 / 16, 37 / 64], '1': [1.5, 43 / 64], [k(1.125)]: [1 + 11 / 16, 3 / 4], [k(1.25)]: [1.875, 27 / 32], [k(1.5)]: [2.25, 1],
};
// ASME B18.2.6, parafuso estrutural (cabeça pesada): altura da cabeça e comprimento de rosca, em polegadas
const ALT_PESADA: Record<string, number> = {
  [k(1 / 2)]: 5 / 16, [k(5 / 8)]: 25 / 64, [k(3 / 4)]: 15 / 32, [k(7 / 8)]: 35 / 64, '1': 39 / 64, [k(1.125)]: 11 / 16,
  [k(1.25)]: 25 / 32, [k(1.375)]: 27 / 32, [k(1.5)]: 15 / 16,
};
const ROSCA_A325: Record<string, number> = {
  [k(1 / 2)]: 1, [k(5 / 8)]: 1.25, [k(3 / 4)]: 1.375, [k(7 / 8)]: 1.5, '1': 1.75, [k(1.125)]: 2, [k(1.25)]: 2, [k(1.375)]: 2.25, [k(1.5)]: 2.25,
};
// DIN 933: M → [chave, altura da cabeça] em mm
const DIN933: Record<number, [number, number]> = {
  3: [5.5, 2], 4: [7, 2.8], 5: [8, 3.5], 6: [10, 4], 8: [13, 5.3], 10: [17, 6.4], 12: [19, 7.5], 14: [22, 8.8], 16: [24, 10], 18: [27, 11.5], 20: [30, 12.5],
  22: [32, 14], 24: [36, 15], 27: [41, 17], 30: [46, 18.7], 33: [50, 21], 36: [55, 22.5],
};

const hexArea = (s: number) => (Math.sqrt(3) / 2) * s * s;
const circ = (d: number) => (Math.PI / 4) * d * d;
const primitivo = (d: number, passo: number) => d - 0.6495 * passo;

/** Comprimento em mm ("2-1/2"", "40", "1 Metro"). */
function compMm(c: string, metrico: boolean) {
  const m = c.match(/^(\d+(?:[.,]\d+)?)\s*metro/i);
  if (m) return Number(m[1].replace(',', '.')) * 1000;
  if (metrico || /^\d+$/.test(c.trim())) return Number(c);
  return pol(c) * IN;
}

/** Peso de uma peça em kg, ou undefined quando a norma do cadastro não define as medidas. */
export function pesoPeca(id: string, tipo: string, bitola: string, comprimento = ''): number | undefined {
  if (!bitola) return undefined;
  const inox = /inox/i.test(id);
  const rho = (inox ? 7.93 : 7.85) / 1e6; // kg/mm³
  const metrico = /^M\d/i.test(bitola);
  const D = metrico ? Number(bitola.slice(1)) / IN : pol(bitola);
  if (!isFinite(D) || D <= 0) return undefined;
  const d = D * IN;
  const tpi = /b7/i.test(id) && D > 1 ? 8 : UNC[k(D)]; // B7 acima de 1": série 8UN
  const passo = metrico ? PASSO[Number(bitola.slice(1))] : tpi ? IN / tpi : undefined;
  if (!passo) return undefined;
  const dp = primitivo(d, passo);

  if (tipo === 'porca' || tipo === 'arruela') {
    const dim = dimensoes(id, bitola);
    if (!dim) return undefined;
    if (dim.tipo === 'porca') return (hexArea(dim.chave) - circ(dp)) * dim.altura * 0.88 * rho; // chanfro das faces
    return (circ(dim.ext) - circ(dim.int)) * dim.esp * rho;
  }

  const L = compMm(comprimento, metrico);
  if (!isFinite(L) || L <= 0) return undefined;
  if (tipo === 'barra') return circ(dp) * L * rho;
  if (tipo !== 'parafuso') return undefined;

  let cabeca: number;
  let chanfro = 0.95;
  let rosca = L; // rosca total
  if (/a325/i.test(id)) {
    const h = ALT_PESADA[k(D)] ?? 0.625 * D;
    cabeca = hexArea((1.5 * D + 1 / 8) * IN) * h * IN;
    if (/rp|parcial/i.test(id)) rosca = Math.min(L, (ROSCA_A325[k(D)] ?? 2 * D) * IN);
  } else if (metrico) {
    const t = DIN933[Number(bitola.slice(1))];
    const [s, kk] = t ?? [1.6 * d, 0.62 * d];
    cabeca = hexArea(s) * kk;
  } else {
    const [f, h] = HEX[k(D)] ?? [1.5 * D, 0.67 * D];
    cabeca = hexArea(f * IN) * h * IN;
    chanfro = 0.8; // cabeça B18.2.1 tem chanfro e face de apoio maiores (ajustado na tabela de referência)
  }
  return (cabeca * chanfro + circ(d) * (L - rosca) + circ(dp) * rosca) * rho;
}

const num = (v: number, casas: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
/** "11,7 kg por 100 peças (117 g cada)" ou "1,27 kg por barra". */
export function pesoTexto(kg: number | undefined, tipo: string) {
  if (kg === undefined) return '';
  if (tipo === 'barra') return `${num(kg, kg < 10 ? 2 : 1)} kg por barra`;
  const cento = kg * 100;
  const g = kg * 1000;
  return `${num(cento, cento < 10 ? 2 : 1)} kg por 100 peças (${g < 10 ? num(g, 1) : Math.round(g)} g cada)`;
}
/** Peso total em texto: "12,4 kg". */
export const kgTexto = (kg: number) => `${num(kg, kg < 10 ? 2 : 1)} kg`;
