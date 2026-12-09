// Conjuntos de "Monte seu conjunto" (parafuso + arruela + porca da mesma norma).
// Vêm do banco (catalogo_kits) quando o build tem acesso a ele; senão, esta lista.
export type Kit = { id: string; rotulo: string; ids: [string, string, string]; padrao: string; nota: string };

export const KITS_PADRAO: Kit[] = [
  { id: 'a325-rp', rotulo: 'A325 rosca parcial', ids: ['a325-rp', 'f436', 'a194-2h'], padrao: '3/4"', nota: 'Parafuso ASME B18.2.6, arruela ASTM F436, porca ASME B18.2.2 (pesada).' },
  { id: 'a325-rt', rotulo: 'A325 rosca total', ids: ['a325-rt', 'f436', 'a194-2h'], padrao: '3/4"', nota: 'Parafuso ASME B18.2.6, arruela ASTM F436, porca ASME B18.2.2 (pesada).' },
  { id: 'a307', rotulo: 'A307', ids: ['a307', 'a994-lisa', 'a563'], padrao: '1/2"', nota: 'Arruela ASME B18.21.1 tipo A, série larga (W); porca ASME B18.2.2.' },
  { id: 'din933-88', rotulo: 'DIN 933 8.8', ids: ['parafuso-din933-8-8', 'arruela-din125', 'porca-din934-8-8'], padrao: 'M16', nota: 'Parafuso DIN 933, arruela DIN 125 A, porca DIN 934.' },
  { id: 'din933-58', rotulo: 'DIN 933 5.8', ids: ['parafuso-din933-5-8', 'arruela-din125', 'porca-din934-5-8'], padrao: 'M16', nota: 'Parafuso DIN 933, arruela DIN 125 A, porca DIN 934.' },
  { id: 'inox', rotulo: 'Inox 304', ids: ['parafuso-inox', 'arruela-inox', 'porca-inox'], padrao: '1/2"', nota: 'Porca ASME B18.2.2. Medidas da arruela inox sob consulta.' },
];

const doBanco = (typeof __CATALOGO_KITS__ !== 'undefined' ? __CATALOGO_KITS__ : []) as Kit[];
const validos = doBanco.filter((k) => k && k.id && Array.isArray(k.ids) && k.ids.length === 3);

export const KITS: Kit[] = validos.length ? validos : KITS_PADRAO;
