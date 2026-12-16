// Busca do catálogo: entende norma, tipo, acabamento e medida na mesma frase.
// Ex.: "A325 1/2", "a325 1/2 x 2", "1-1/2x4", "porca 2H", "arruela F436", "barra B7",
// "parafuso estrutural GF", "din 933 m12 x 40", "inox 3/8".
// Sem dependências do navegador: dá para testar no Node.

/** Uma medida do produto: [bitola, comprimento, slug da página da medida, acabamentos separados por |] */
export type MedidaBusca = [string, string, string, string];
export type ProdutoBusca = {
  id: string;
  /** título, norma, material, acabamentos, código e palavras extras, já normalizados */
  t: string;
  d: string[];
  l: string[];
  f: string[];
  m: MedidaBusca[];
};

export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

// Palavras que não ajudam a filtrar.
const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'para', 'e', 'x', 'em', 'pol', 'polegada', 'polegadas', 'sextavada', 'sextavado', 'classe', 'grau', 'tipo', 'astm', 'mm', 'banho', 'acabamento', 'medida', 'medidas', 'preco', 'orcamento', 'comprimento', 'bitola']);

// Apelidos do dia a dia -> o que aparece no cadastro (basta um bater).
const APELIDOS: Record<string, string[]> = {
  gf: ['galvanizado a fogo'],
  galv: ['galvanizado'],
  galvanizada: ['galvanizado'],
  fogo: ['galvanizado a fogo'],
  zb: ['zincado'],
  zinco: ['zincado'],
  zincada: ['zincado'],
  bicromatizado: ['zincado'],
  en: ['enegrecido'],
  enegrecida: ['enegrecido'],
  preto: ['enegrecido'],
  preta: ['enegrecido'],
  oxidado: ['enegrecido'],
  polido: ['polido'],
  natural: ['natural', 'polido'],
  sem: ['natural', 'polido'],
  inoxidavel: ['inox'],
  estrutural: ['a325', 'f436', '2h', 'b7'],
  estruturais: ['a325', 'f436', '2h', 'b7'],
  rt: ['rosca total', 'rosca inteira'],
  rp: ['rosca parcial'],
  inteira: ['rosca total', 'rosca inteira'],
  total: ['rosca total', 'rosca inteira'],
  tirante: ['barra'],
  prisioneiro: ['barra'],
  chumbador: ['barra'],
  'a193': ['a193'],
  'a194': ['a194'],
};

const ehPolegada = (t: string) => /^\d+(-\d+\/\d+)?$/.test(t) || /^\d+\/\d+$/.test(t);
const ehMedida = (t: string) => ehPolegada(t) || /^m\d+(\.\d+)?$/.test(t) || /^\d+(mm|m)$/.test(t);

export type Consulta = { medidas: string[]; palavras: string[]; texto: string };

export function interpretar(q: string): Consulta {
  let s = norm(q)
    .replace(/[″”“"'`´]/g, ' ')
    .replace(/(\d)\s*(?:x|×|\*)\s*(?=[\dm])/g, '$1 x ') // 1/2x2, m12x40
    .replace(/(^|\s)(\d)[.\s]+(\d+\/\d+)(?=\s|$)/g, '$1$2-$3') // 1.1/2 e 1 1/2 -> 1-1/2
    .replace(/(\d)\s*(metros?|mts?)(?=\s|$)/g, '$1m') // 3 metros -> 3m
    .replace(/\b(m)\s+(\d)/g, '$1$2') // m 12 -> m12
    .replace(/[,;()]+/g, ' ');
  const tokens = s.split(/\s+/).filter(Boolean);
  const medidas: string[] = [];
  const palavras: string[] = [];
  for (const t of tokens) {
    if (VAZIAS.has(t)) continue;
    if (ehMedida(t)) medidas.push(t);
    else palavras.push(t.length > 4 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t);
  }
  return { medidas, palavras, texto: s.trim() };
}

/** Valor do cadastro ("1-1/2\"", "M12", "40", "3 Metros") na forma da busca. */
const valor = (v: string) =>
  norm(v)
    .replace(/["\s]/g, '')
    .replace(/metros?$/, 'm');

/** A medida digitada confere com a bitola (ou com o comprimento) do cadastro? */
function confere(digitado: string, cadastro: string, ehBitola: boolean) {
  const v = valor(cadastro);
  if (!v) return false;
  if (digitado === v) return true;
  const n = digitado.replace(/mm$/, '');
  if (ehBitola) return v === `m${n}`; // "12" ou "12mm" -> M12
  if (/metros?$/.test(digitado)) return v === digitado.replace(/metros?$/, 'm');
  return v === n; // "40mm" -> 40
}

function palavraBate(p: ProdutoBusca, w: string) {
  const alternativas = APELIDOS[w] ?? [w];
  return alternativas.some((a) => p.t.includes(a));
}

export type Resultado = { ok: boolean; medidas: MedidaBusca[] };

export function avaliar(p: ProdutoBusca, c: Consulta, ignorar: Set<string> = new Set()): Resultado {
  const palavras = c.palavras.filter((w) => !ignorar.has(w));
  if (!palavras.every((w) => palavraBate(p, w))) return { ok: false, medidas: [] };
  // Número solto que é palavra do cadastro (ex.: "inox 304", "din 933") não é medida.
  const medidas = c.medidas.filter((m) => !(/^\d+$/.test(m) && new RegExp(`\\b${m}\\b`).test(p.t)));
  if (!medidas.length) return { ok: true, medidas: [] };

  const acab = palavras.filter((w) => ['gf', 'galv', 'galvanizado', 'galvanizada', 'fogo', 'zb', 'zinco', 'zincado', 'zincada', 'en', 'enegrecido', 'enegrecida', 'preto', 'preta', 'oxidado', 'polido', 'natural'].includes(w));
  const acabOk = (fs: string) => !acab.length || acab.every((w) => (APELIDOS[w] ?? [w]).some((a) => norm(fs).includes(a)));

  const [b, comp] = medidas;
  let achadas: MedidaBusca[];
  if (comp !== undefined) {
    achadas = p.m.filter((m) => confere(b, m[0], true) && confere(comp, m[1], false) && acabOk(m[3]));
    // Combinação que não está no sistema: o produto continua aparecendo se tiver a bitola
    // (comprimento sob consulta), para o cliente não achar que não trabalhamos com ela.
    return { ok: achadas.length > 0 || p.d.some((d) => confere(b, d, true)), medidas: achadas };
  }
  // Uma medida só: primeiro como bitola; se não for bitola de nada, como comprimento.
  achadas = p.m.filter((m) => confere(b, m[0], true) && acabOk(m[3]));
  if (achadas.length || p.d.some((d) => confere(b, d, true))) return { ok: true, medidas: achadas };
  achadas = p.m.filter((m) => confere(b, m[1], false) && acabOk(m[3]));
  return { ok: achadas.length > 0 || p.l.some((l) => confere(b, l, false)), medidas: achadas };
}

/** Busca com tolerância: se nada bater, tenta de novo sem as palavras que não existem em produto nenhum. */
export function buscar(produtos: ProdutoBusca[], q: string) {
  const c = interpretar(q);
  if (!c.medidas.length && !c.palavras.length) return { consulta: c, ignoradas: [] as string[], res: new Map(produtos.map((p) => [p.id, { ok: true, medidas: [] } as Resultado])) };
  let res = new Map(produtos.map((p) => [p.id, avaliar(p, c)]));
  let ignoradas: string[] = [];
  if (![...res.values()].some((r) => r.ok)) {
    ignoradas = c.palavras.filter((w) => !produtos.some((p) => palavraBate(p, w)));
    if (ignoradas.length) res = new Map(produtos.map((p) => [p.id, avaliar(p, c, new Set(ignoradas))]));
  }
  return { consulta: c, ignoradas, res };
}
