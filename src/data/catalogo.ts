import produtosRaw from './produtos.json';
import variantesRaw from './variantes.json';

export type Produto = {
  id: string;
  productType: 'parafuso' | 'barra' | 'porca' | 'arruela';
  baseCode: string;
  name: string;
  image: string;
  shortDescription: string;
  longDescription: string;
  configurableOptions: { diameters: string[]; lengths: string[] | null; finishes: string[] };
  technicalInfo: { label: string; value: string }[];
  applicationsList: string[];
  relatedProducts: string[];
  active?: boolean;
  /** Combinações que existem no sistema: [bitola, comprimento, acabamento, código]. */
  variants?: Variante[];
};

export type Variante = [bitola: string, comprimento: string, acabamento: string, codigo: string];

export type Linha = {
  tipo: Produto['productType'];
  slug: string;
  nome: string;
  singular: string;
  resumo: string;
  texto: string;
  imagem: string;
};

export const LINHAS: Linha[] = [
  {
    tipo: 'parafuso',
    slug: 'parafusos',
    nome: 'Parafusos',
    singular: 'Parafuso',
    resumo: 'Sextavados estruturais ASTM, DIN e inox para ligações parafusadas.',
    texto:
      'Parafusos sextavados para estruturas metálicas, montagem industrial e construção. Linhas ASTM A325 (rosca parcial e total) e A307, DIN 933 nas classes 5.8 e 8.8 e inox AISI 304, em acabamento galvanizado a fogo, zincado branco ou natural.',
    imagem: 'parafuso-a325-rp.png',
  },
  {
    tipo: 'barra',
    slug: 'barras-roscadas',
    nome: 'Barras Roscadas',
    singular: 'Barra roscada',
    resumo: 'Barras de 1 e 3 metros em aço carbono, B7 e inox.',
    texto:
      'Barras roscadas para chumbadores, tirantes e fixação de tubulações. Aço SAE 1010/1020, ASTM A193 B7 para alta resistência e inox 304, em barras de 1 ou 3 metros.',
    imagem: 'barra-b7.png',
  },
  {
    tipo: 'porca',
    slug: 'porcas',
    nome: 'Porcas',
    singular: 'Porca',
    resumo: 'Sextavadas ASTM A194 2H, A563, DIN 934 e inox.',
    texto:
      'Porcas sextavadas para cada classe de parafuso: ASTM A194 2H para alta resistência, A563 para uso geral, DIN 934 nas classes 5.8 e 8.8 e inox 304.',
    imagem: 'porca-a194-2h.png',
  },
  {
    tipo: 'arruela',
    slug: 'arruelas',
    nome: 'Arruelas',
    singular: 'Arruela',
    resumo: 'Lisas ASTM F436, A994, DIN 125 e inox.',
    texto:
      'Arruelas lisas para distribuir a carga e proteger a superfície: ASTM F436 temperada para ligações estruturais, A994, DIN 125 e inox 304.',
    imagem: 'arruela-f436.png',
  },
];

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const prefixo: Record<Produto['productType'], RegExp> = {
  parafuso: /^parafuso-sextavado-/,
  barra: /^barra-roscada-/,
  porca: /^porca-sextavada-/,
  arruela: /^arruela-/,
};

// Produtos da planilha (área admin) quando houver; senão o catálogo embutido.
const daPlanilha = (typeof __PLANILHA_PRODUTOS__ !== 'undefined' ? __PLANILHA_PRODUTOS__ : []) as Produto[];
const TIPOS = ['parafuso', 'barra', 'porca', 'arruela'];
const ORDEM_ACAB = ['Galvanizado a Fogo', 'Zincado Branco', 'Enegrecido', 'Polido', 'Natural (Polido)', 'Inox Polido'];
// Comprimentos de antes (catálogo embutido): o Vitor quer todos eles em todas as bitolas, além dos da lista (09/12).
const COMP_ANTIGOS = new Map((produtosRaw as Produto[]).map((p) => [p.id, p.configurableOptions?.lengths ?? []]));
const VARIANTES = variantesRaw as unknown as Record<string, Variante[]>;
const brutos: Produto[] = (daPlanilha.length ? daPlanilha : (produtosRaw as Produto[])).map((p) => ({
  ...p,
  // banco já com a coluna de variantes: vale o banco; banco antigo ou catálogo embutido: src/data/variantes.json
  variants: daPlanilha.length && Array.isArray(p?.variants) ? p.variants : (VARIANTES[p?.id] ?? []),
}));
// O site mostra só o que existe no sistema: com variantes cadastradas, as opções saem delas e
// produto sem nenhuma variante fica fora. Sem variante nenhuma no catálogo, vale o cadastro antigo.
const temVariantes = brutos.some((p) => p.variants?.length);
const base: Produto[] = brutos
  .filter((p) => p && p.id && p.name && TIPOS.includes(p.productType) && p.active !== false)
  .filter((p) => !temVariantes || p.variants!.length)
  .map((p) => (p.variants!.length ? { ...p, configurableOptions: opcoesDe(p.variants!, p.id) } : p));


function opcoesDe(vs: Variante[], id: string): Produto['configurableOptions'] {
  const mm = (s: string) =>
    /^M\d/.test(s) ? Number(s.slice(1)) : /metro/i.test(s) ? parseFloat(s) * 1000
    : /"$/.test(s) ? s.replace('"', '').split('-').reduce((t, p) => t + (p.includes('/') ? Number(p.split('/')[0]) / Number(p.split('/')[1]) : Number(p)), 0) * 25.4
    : Number(s);
  // polegada primeiro, depois milímetro (produto com as duas, ex.: inox 304)
  const mmSis = (s: string) => /^M\d/.test(s) || /^\d+$/.test(s);
  const uniq = (i: number, extra: string[] = []) =>
    [...new Set([...vs.map((v) => v[i]), ...extra].filter(Boolean))].sort((a, b) => Number(mmSis(a)) - Number(mmSis(b)) || (mm(a) || 1e9) - (mm(b) || 1e9));
  const lengths = uniq(1, vs.some((v) => v[1]) ? (COMP_ANTIGOS.get(id) ?? []) : []);
  return { diameters: uniq(0), lengths: lengths.length ? lengths : null, finishes: ORDEM_ACAB.filter((a) => vs.some((v) => v[2] === a)) };
}

const vistos = new Set<string>();
export const PRODUTOS = base.map((p) => {
  const linha = LINHAS.find((l) => l.tipo === p.productType)!;
  const nome = p.name.replace(/INTERIA/g, 'INTEIRA');
  let slug = slugify(nome).replace(prefixo[p.productType], '') || slugify(p.id);
  if (vistos.has(`${linha.slug}/${slug}`)) slug = `${slug}-${slugify(p.id)}`;
  vistos.add(`${linha.slug}/${slug}`);
  return {
    ...p,
    configurableOptions: {
      diameters: p.configurableOptions?.diameters ?? [],
      lengths: p.configurableOptions?.lengths?.length ? p.configurableOptions.lengths : null,
      finishes: p.configurableOptions?.finishes ?? [],
    },
    variants: p.variants ?? [],
    technicalInfo: p.technicalInfo ?? [],
    applicationsList: p.applicationsList ?? [],
    relatedProducts: p.relatedProducts ?? [],
    name: nome,
    slug,
    linha,
    url: `/produtos/${linha.slug}/${slug}/`,
    norma: (p.technicalInfo ?? []).find((t) => t.label === 'Norma Principal')?.value ?? '',
    material: (p.technicalInfo ?? []).find((t) => t.label === 'Material Base')?.value ?? '',
    titulo: tituloBonito(nome),
  };
});

export type ProdutoCompleto = (typeof PRODUTOS)[number];

/** "PARAFUSO SEXTAVADO ASTM A325 – ROSCA PARCIAL" -> "Parafuso Sextavado ASTM A325 – Rosca Parcial" */
export function tituloBonito(nome: string) {
  const siglas = /^(ASTM|DIN|SAE|AISI|A\d+|B\d+|F\d+|\d+H|[0-9.]+)$/;
  return nome
    .split(' ')
    .map((w) => (siglas.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(' ');
}

export const produtosDaLinha = (tipo: Produto['productType']) => PRODUTOS.filter((p) => p.productType === tipo);
export const produtoPorId = (id: string) => PRODUTOS.find((p) => p.id === id);

/** Norma da bitola escolhida. Produto com polegada e milímetro guarda "Norma A (polegada) · Norma B (mm)". */
export function normaDa(p: { norma: string }, bitola: string) {
  const partes = p.norma.split(' · ');
  if (partes.length < 2) return p.norma;
  const metrico = /^M\d/i.test(bitola.trim());
  const parte = partes.find((x) => (metrico ? /\(mm\)$/ : /\(polegada\)$/).test(x));
  return (parte ?? p.norma).replace(/ \((mm|polegada)\)$/, '');
}

export const NORMAS = [...new Set(PRODUTOS.map((p) => p.norma))];
export const ACABAMENTOS = [...new Set(PRODUTOS.flatMap((p) => p.configurableOptions.finishes))];
