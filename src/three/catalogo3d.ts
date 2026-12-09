// Modelo 3D de cada imagem do catálogo (mesmo nome do arquivo em src/assets/produtos).
import { Group, type Object3D } from 'three';
import type { Dim } from './dimensoes';
import { arruela, barraRoscada, materialAco, parafuso, porca, type Acabamento } from './pecas';

export type Spec = { tipo: 'parafuso' | 'barra' | 'porca' | 'arruela'; acab?: Acabamento; rosca?: number; pesado?: boolean; comprimento?: number };

export const SPECS: Record<string, Spec> = {
  'parafuso-a325-rp': { tipo: 'parafuso', pesado: true, comprimento: 4.6, rosca: 1.7, acab: 'zincado' },
  'parafuso-a325-rt': { tipo: 'parafuso', pesado: true, comprimento: 4.6, acab: 'zincado' },
  'parafuso-a307': { tipo: 'parafuso', comprimento: 4.6, acab: 'zincado' },
  'parafuso-din933-58': { tipo: 'parafuso', comprimento: 4.6, acab: 'zincado' },
  'parafuso-din933-88': { tipo: 'parafuso', comprimento: 4.6, acab: 'zincado' },
  'parafuso-inox-304': { tipo: 'parafuso', comprimento: 4.6, acab: 'inox' },
  'barra-1020': { tipo: 'barra', acab: 'zincado' },
  'barra-b7': { tipo: 'barra', acab: 'zincado' },
  'barra-inox-304': { tipo: 'barra', acab: 'inox' },
  'porca-a194-2h': { tipo: 'porca', pesado: true, acab: 'zincado' },
  'porca-a563': { tipo: 'porca', acab: 'zincado' },
  'porca-din934-58': { tipo: 'porca', acab: 'zincado' },
  'porca-din934-88': { tipo: 'porca', acab: 'zincado' },
  'porca-inox-304': { tipo: 'porca', acab: 'inox' },
  'arruela-f436': { tipo: 'arruela', acab: 'galvanizado' },
  'arruela-a994': { tipo: 'arruela', acab: 'galvanizado' },
  'arruela-din125': { tipo: 'arruela', acab: 'zincado' },
  'arruela-inox-304': { tipo: 'arruela', acab: 'inox' },
};

export const specDe = (arquivo: string): Spec | undefined => SPECS[arquivo.replace(/\.[a-z]+$/i, '')];

// ---------------------------------------------------------------- medidas
/** "1-1/4\"" → 1.25 (polegadas). */
export function polegadas(t: string) {
  const m = t.replace(/["”]/g, '').trim().match(/^(\d+)?(?:[- ]?(\d+)\/(\d+))?$/);
  if (!m) return NaN;
  return (m[1] ? Number(m[1]) : 0) + (m[2] ? Number(m[2]) / Number(m[3]) : 0);
}
const UNC: Record<string, number> = { '0.25': 20, '0.3125': 18, '0.375': 16, '0.4375': 14, '0.5': 13, '0.625': 11, '0.75': 10, '0.875': 9, '1': 8, '1.125': 7, '1.25': 7, '1.375': 6, '1.5': 6 };
const METRICO: Record<number, number> = { 6: 1, 8: 1.25, 10: 1.5, 12: 1.75, 14: 2, 16: 2, 20: 2.5, 22: 2.5, 24: 3, 27: 3, 30: 3.5, 33: 3.5, 36: 4 };
/** Comprimento de rosca do parafuso estrutural (ASME B18.2.6, usado pelo ASTM A325/F3125), em polegadas. */
const ROSCA_A325: Record<string, number> = { '0.5': 1, '0.625': 1.25, '0.75': 1.375, '0.875': 1.5, '1': 1.75, '1.125': 2, '1.25': 2, '1.375': 2.25, '1.5': 2.25 };

export type Medida = { d: number; L?: number; passo: number; rosca?: number; metrico: boolean };

/** Converte bitola e comprimento do formulário em mm. comprimento vazio ou "Outros" → sem L. */
export function medida(diametro: string, comprimento?: string, s?: Spec): Medida | null {
  const metrico = /^M\d/i.test(diametro);
  let d: number;
  let passo: number;
  if (metrico) {
    d = Number(diametro.slice(1));
    passo = METRICO[d] ?? d * 0.15;
  } else {
    const pol = polegadas(diametro);
    if (!isFinite(pol) || pol <= 0) return null;
    d = pol * 25.4;
    passo = 25.4 / (UNC[String(pol)] ?? 1 / (0.12 * pol));
  }
  let L: number | undefined;
  if (comprimento) {
    const metros = comprimento.match(/^(\d+(?:[.,]\d+)?)\s*metro/i);
    if (metros) L = Number(metros[1].replace(',', '.')) * 1000;
    else if (metrico || /^\d+$/.test(comprimento.trim())) L = Number(comprimento);
    else {
      const pol = polegadas(comprimento);
      if (isFinite(pol) && pol > 0) L = pol * 25.4;
    }
    if (L !== undefined && !(L > 0)) L = undefined;
  }
  let rosca: number | undefined;
  if (s?.tipo === 'parafuso' && s.rosca !== undefined && L) {
    // rosca parcial. Polegada: comprimento de rosca da ASME B18.2.6 (parafuso estrutural A325).
    // Métrico: DIN 931 / ISO 4014: b = 2d+6 (L ≤ 125), 2d+12 (125 < L ≤ 200), 2d+25 (L > 200).
    const r = metrico
      ? 2 * d + (L <= 125 ? 6 : L <= 200 ? 12 : 25)
      : (ROSCA_A325[String(polegadas(diametro))] ?? 2 * polegadas(diametro)) * 25.4;
    rosca = Math.min(L, r);
  }
  return { d, L, passo, rosca, metrico };
}

/** Peça centrada na origem, eixo principal em y. Com medida: em mm, nas proporções reais. */
export function montarPeca(s: Spec, leve = false, m?: Medida | null, dim?: Dim, acab?: Acabamento): Object3D {
  const mat = materialAco(acab ?? s.acab ?? 'zincado');
  let obj: Object3D;
  if (m) {
    const passo = m.passo / m.d;
    if (s.tipo === 'parafuso') {
      const L = (m.L ?? m.d * 4) / m.d;
      obj = parafuso({ comprimento: L, rosca: m.rosca !== undefined ? m.rosca / m.d : undefined, pesado: s.pesado, material: mat, leve, passo });
      obj.position.y = L / 2 - 0.3;
    } else if (s.tipo === 'barra') {
      // barra: mostra um trecho de 10 diâmetros (o comprimento total vai na cota)
      obj = barraRoscada({ comprimento: 10, material: mat, passo, leve });
    } else if (s.tipo === 'porca') {
      const dp = dim?.tipo === 'porca' ? dim : undefined;
      const h = dp ? dp.altura / m.d : s.pesado ? 0.98 : 0.84;
      obj = porca({ pesada: s.pesado, material: mat, leve, passo, chave: dp && dp.chave / m.d, altura: h });
      obj.position.y = -h / 2;
    } else {
      if (!acab) {
        mat.roughness = 0.4;
        mat.color.set('#8f959c');
      }
      const da = dim?.tipo === 'arruela' ? dim : undefined;
      const e = da ? da.esp / m.d : 0.17;
      obj = arruela({ material: mat, externo: da && da.ext / m.d, interno: da && da.int / m.d, espessura: e });
      obj.position.y = -e / 2;
    }
    const g = new Group();
    g.add(obj);
    g.scale.setScalar(m.d);
    return g;
  }
  if (s.tipo === 'parafuso') {
    obj = parafuso({ comprimento: s.comprimento, rosca: s.rosca, pesado: s.pesado, material: mat, leve });
    obj.position.y = (s.comprimento ?? 4.6) / 2 - 0.3;
  } else if (s.tipo === 'barra') {
    obj = barraRoscada({ comprimento: 8, material: mat, leve });
  } else if (s.tipo === 'porca') {
    obj = porca({ pesada: s.pesado, material: mat, leve });
    obj.position.y = -0.45;
  } else {
    mat.roughness = 0.4;
    mat.color.set('#8f959c');
    obj = arruela({ material: mat });
    obj.position.y = -0.085;
  }
  const g = new Group();
  g.add(obj);
  return g;
}
