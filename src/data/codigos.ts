/* Código próprio da Fortifica (Vitor, 10/12): TIPO+NORMA-BITOLA-COMPRIMENTO-BANHO.
 * Ex.: parafuso A325 1/2" x 1-1/2" galvanizado a fogo = P325-12-112-F.
 * Tipo: P parafuso, B barra, C porca, A arruela. Bitola e comprimento em polegada sem a barra
 * (1/2 = 12, 1-1/2 = 112, 1 = 1); métrico M12 e comprimento em mm; barra 1M/3M.
 * Banho: F fogo, Z zincado, E enegrecido, N natural/polido, I inox.
 * O mesmo esquema está no painel (src/domain/site/itensVendaveis.ts) e no gerador
 * /mnt/project-files/fortifica/catalogo/gerar-codigos-novos.py. */

export const PREFIXO: Record<string, string> = {
  'a325-rp': 'P325', 'a325-rt': 'P325T', a307: 'P307', 'parafuso-inox': 'P304',
  'parafuso-din933-5-8': 'P9335', 'parafuso-din933-8-8': 'P9338',
  'barra-1020': 'B1020', 'barra-b7': 'BB7', 'barra-inox': 'B304',
  'a194-2h': 'C194', a563: 'C563', 'porca-din934-5-8': 'C9345', 'porca-din934-8-8': 'C9348', 'porca-inox': 'C304',
  f436: 'A436', 'a994-lisa': 'A994', 'arruela-din125': 'A125', 'arruela-inox': 'A304',
};

/* Base antiga (lista do ERP) → prefixo novo, para quem só conhece a base. */
const PREFIXO_DA_BASE: Record<string, string> = {
  A325: 'P325', A325RI: 'P325T', A307: 'P307', A307304: 'P304', '93358': 'P9335', '93388': 'P9338',
  B165: 'B1020', B165B7: 'BB7', B165304: 'B304', A1942H: 'C194', '563': 'C563', '934CL6': 'C9345', '934CL6M': 'C9345',
  '934CL8': 'C9348', '934CL8M': 'C9348', '563304': 'C304', F436: 'A436', '994': 'A994', '125A': 'A125', '125AM': 'A125', '994304': 'A304',
};

export const BANHO: Record<string, string> = {
  'Galvanizado a Fogo': 'F', 'Zincado Branco': 'Z', Enegrecido: 'E', Polido: 'N', 'Natural (Polido)': 'N', 'Inox Polido': 'I',
};

/** 1/2" → 12; 1-1/2" → 112; 2.1/2 → 212; 1" → 1. */
export function polCodigo(v: string) {
  const s = v.replace(/["”]/g, '').trim();
  let m = s.match(/^(\d+)[.\- ](\d+)\/(\d+)$/);
  if (m) return m[1] + m[2] + m[3];
  m = s.match(/^(\d+)\/(\d+)$/);
  if (m) return m[1] + m[2];
  if (/^\d+$/.test(s)) return s;
  return '';
}

export const bitolaCodigo = (b: string) => (/^M\d/i.test(b.trim()) ? b.trim().toUpperCase() : polCodigo(b));

export function comprimentoCodigo(c: string) {
  if (!c) return '';
  if (/metro/i.test(c)) return `${parseInt(c, 10)}M`;
  const mm = c.match(/^(\d+(?:[.,]\d+)?)\s*mm$/i);
  if (mm) return mm[1].replace(/[.,]/, '');
  return polCodigo(c);
}

export function prefixoDe(id?: string, baseCode?: string) {
  const base = (baseCode || '').trim().toUpperCase();
  return (id && PREFIXO[id]) || PREFIXO_DA_BASE[base] || base;
}

/** Código novo pela regra; '' quando falta alguma parte (medida fora do padrão). */
export function codigoFortifica(prefixo: string, bitola: string, comprimento: string, acabamento: string) {
  const b = bitolaCodigo(bitola);
  const c = comprimentoCodigo(comprimento);
  const banho = BANHO[acabamento] ?? '';
  if (!prefixo || !b || (comprimento && !c)) return '';
  return [prefixo, b, c, banho].filter(Boolean).join('-');
}
