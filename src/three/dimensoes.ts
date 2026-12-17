// Medidas de porcas e arruelas conforme a norma de cada produto (em mm).
// Fontes: ASME B18.2.2 (porca sextavada e sextavada pesada), DIN 934, ASTM F436, DIN 125 A,
// ASME B18.21.1 arruela lisa tipo A série larga (W), usada como dimensional da A994.

export type Norma = 'hex-pesada' | 'hex' | 'din934' | 'f436' | 'din125' | 'b18-w';
export type DimPorca = { tipo: 'porca'; norma: string; chave: number; cantos: number; altura: number; pol?: { chave: string; altura: string } };
export type DimArruela = { tipo: 'arruela'; norma: string; ext: number; int: number; esp: number; espMin?: number; espMax?: number; pol?: { ext: string; int: string } };
export type Dim = DimPorca | DimArruela;

const IN = 25.4;
const COS30 = Math.cos(Math.PI / 6);

/** Norma dimensional a partir do id do produto ou do nome da imagem. */
export function normaDe(ref: string): Norma | undefined {
  const r = ref.toLowerCase();
  if (/a194|2h/.test(r)) return 'hex-pesada';
  if (/a563|porca-inox/.test(r)) return 'hex';
  if (/din-?934/.test(r)) return 'din934';
  if (/f436/.test(r)) return 'f436';
  if (/din-?125/.test(r)) return 'din125';
  if (/a994/.test(r)) return 'b18-w';
  return undefined; // arruela inox em polegada: o cadastro não define a norma dimensional
}

/** 0.484375 → 31/64" (até 64 avos). */
export function fracaoPol(pol: number) {
  let num = Math.round(pol * 64);
  const int = Math.floor(num / 64);
  num %= 64;
  let den = 64;
  while (num && num % 2 === 0) {
    num /= 2;
    den /= 2;
  }
  return num ? `${int ? int + '-' : ''}${num}/${den}"` : `${int}"`;
}

/** "1-1/4\"" → 1.25 */
function pol(t: string) {
  const m = t.replace(/["”]/g, '').trim().match(/^(\d+)?(?:[- ]?(\d+)\/(\d+))?$/);
  if (!m) return NaN;
  return (m[1] ? Number(m[1]) : 0) + (m[2] ? Number(m[2]) / Number(m[3]) : 0);
}

// ASME B18.2.2, porca sextavada comum: bitola → [chave, altura] em polegadas
const HEX: Record<string, [number, number]> = {
  '0.1875': [3 / 8, 1 / 8], // 3/16" (nº 10): porca sextavada de máquina, ASME B18.6.3
  '0.25': [7 / 16, 7 / 32],
  '0.3125': [1 / 2, 17 / 64],
  '0.375': [9 / 16, 21 / 64],
  '0.4375': [11 / 16, 3 / 8],
  '0.5': [3 / 4, 7 / 16],
  '0.5625': [7 / 8, 31 / 64],
  '0.625': [15 / 16, 35 / 64],
  '0.75': [1 + 1 / 8, 41 / 64],
  '0.875': [1 + 5 / 16, 3 / 4],
  '1': [1 + 1 / 2, 55 / 64],
  '1.125': [1 + 11 / 16, 31 / 32],
  '1.25': [1 + 7 / 8, 1 + 1 / 16],
  '1.5': [2 + 1 / 4, 1 + 9 / 32],
};
// DIN 934: M → [s, m] em mm
const DIN934: Record<number, [number, number]> = {
  3: [5.5, 2.4], 4: [7, 3.2], 5: [8, 4], 6: [10, 5], 8: [13, 6.5], 10: [17, 8], 12: [19, 10], 14: [22, 11], 16: [24, 13], 18: [27, 15], 20: [30, 16],
  22: [32, 18], 24: [36, 19], 27: [41, 22], 30: [46, 24], 33: [50, 26], 36: [55, 29],
};
// ASTM F436 (arruela circular): bitola → [furo, externo, esp. mín, esp. máx] em polegadas
const F436: Record<string, [number, number, number, number]> = {
  '0.5': [0.531, 1.063, 0.097, 0.177],
  '0.625': [0.688, 1.313, 0.122, 0.177],
  '0.75': [0.813, 1.469, 0.122, 0.177],
  '0.875': [0.938, 1.75, 0.136, 0.177],
  '1': [1.125, 2, 0.136, 0.177],
  '1.125': [1.25, 2.25, 0.136, 0.177],
  '1.25': [1.375, 2.5, 0.136, 0.177],
  '1.375': [1.5, 2.75, 0.136, 0.177],
  '1.5': [1.625, 3, 0.136, 0.177],
};
// ASME B18.21.1, arruela lisa tipo A série larga (W): bitola → [furo, externo, esp., esp. máx, esp. mín] em polegadas
const B18W: Record<string, [number, number, number, number, number]> = {
  '0.25': [0.312, 0.734, 0.065, 0.08, 0.051],
  '0.3125': [0.375, 0.875, 0.083, 0.104, 0.064],
  '0.375': [0.438, 1, 0.083, 0.104, 0.064],
  '0.5': [0.562, 1.375, 0.109, 0.132, 0.086],
  '0.625': [0.688, 1.75, 0.134, 0.16, 0.108],
  '0.75': [0.812, 2, 0.148, 0.177, 0.122],
  '0.875': [0.938, 2.25, 0.165, 0.192, 0.136],
  '1': [1.062, 2.5, 0.165, 0.192, 0.136],
  '1.125': [1.25, 2.75, 0.165, 0.192, 0.136],
  '1.25': [1.375, 3, 0.165, 0.192, 0.136],
  '1.5': [1.625, 3.5, 0.18, 0.213, 0.153],
};
// DIN 125 A: M → [d1, d2, h] em mm
const DIN125: Record<number, [number, number, number]> = {
  3: [3.2, 7, 0.5], 4: [4.3, 9, 0.8], 5: [5.3, 10, 1],
  6: [6.4, 12, 1.6], 8: [8.4, 16, 1.6], 10: [10.5, 20, 2], 12: [13, 24, 2.5], 14: [15, 28, 2.5], 16: [17, 30, 3],
  20: [21, 37, 3], 22: [23, 39, 3], 24: [25, 44, 4], 27: [28, 50, 4], 30: [31, 56, 4], 33: [34, 60, 5], 36: [37, 66, 5],
  39: [40, 72, 6], 42: [43, 78, 7], 45: [46, 85, 7], 48: [50, 92, 8],
};

/** Medidas da peça para a bitola escolhida, ou undefined se a norma não define. */
export function dimensoes(ref: string, diametro: string): Dim | undefined {
  const metrico = /^M\d/i.test(diametro);
  let n = normaDe(ref);
  // inox 304 tem polegada (ASME) e milímetro (DIN 934 / DIN 125 A) no mesmo produto
  if (metrico && /porca-inox/i.test(ref)) n = 'din934';
  if (metrico && /arruela-inox/i.test(ref)) n = 'din125';
  if (!n || !diametro) return undefined;
  if (n === 'din934' || n === 'din125') {
    if (!metrico) return undefined;
    const d = Number(diametro.slice(1));
    if (n === 'din934') {
      const t = DIN934[d];
      return t && { tipo: 'porca', norma: 'DIN 934', chave: t[0], cantos: t[0] / COS30, altura: t[1] };
    }
    const t = DIN125[d];
    return t && { tipo: 'arruela', norma: 'DIN 125 A', int: t[0], ext: t[1], esp: t[2] };
  }
  if (metrico) return undefined;
  const p = pol(diametro);
  if (!isFinite(p) || p <= 0) return undefined;
  if (n === 'hex-pesada' || n === 'hex') {
    let f: number;
    let h: number;
    if (n === 'hex-pesada') {
      f = 1.5 * p + 1 / 8;
      h = p - 1 / 64;
    } else {
      const t = HEX[String(p)];
      if (!t) return undefined;
      [f, h] = t;
    }
    return {
      tipo: 'porca',
      norma: n === 'hex-pesada' ? 'ASME B18.2.2 (sextavada pesada)' : 'ASME B18.2.2 (sextavada)',
      chave: f * IN,
      cantos: (f / COS30) * IN,
      altura: h * IN,
      pol: { chave: fracaoPol(f), altura: fracaoPol(h) },
    };
  }
  if (n === 'b18-w') {
    const w = B18W[String(p)];
    return w && { tipo: 'arruela', norma: 'ASME B18.21.1 tipo A (W)', int: w[0] * IN, ext: w[1] * IN, esp: w[2] * IN, espMin: w[4] * IN, espMax: w[3] * IN };
  }
  const t = F436[String(p)];
  if (!t) return undefined;
  return {
    tipo: 'arruela',
    norma: 'ASTM F436',
    int: t[0] * IN,
    ext: t[1] * IN,
    esp: ((t[2] + t[3]) / 2) * IN,
    espMin: t[2] * IN,
    espMax: t[3] * IN,
    pol: { ext: t[1].toFixed(3).replace('.', ',') + '"', int: t[0].toFixed(3).replace('.', ',') + '"' },
  };
}

export const mm = (v: number) => `${(Math.round(v * 10 + 1e-6) / 10).toLocaleString('pt-BR')}`;

/** Texto curto para o orçamento, ex. "alt. 12,3 × larg. 22,2 mm (entre cantos 25,7)". */
export function dimTexto(d: Dim) {
  if (d.tipo === 'porca') return `altura ${mm(d.altura)} mm · largura ${mm(d.chave)} mm (entre cantos ${mm(d.cantos)})`;
  const esp = d.espMin !== undefined ? `${mm(d.espMin!)}–${mm(d.espMax!)}` : mm(d.esp);
  return `Ø ext. ${mm(d.ext)} · Ø int. ${mm(d.int)} · espessura ${esp} mm`;
}
