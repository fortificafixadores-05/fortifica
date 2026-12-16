const DEFAULTS = {
  nome: 'Fortifica Fixadores',
  url: 'https://fortificafixadores.com.br',
  descricao:
    'Distribuidora de parafusos em SP com envio para todo o Brasil: ASTM A325 e A307, barras roscadas B7, porcas 2H e A563, arruelas F436, DIN e inox 304.',
  whatsapp: '5511988449534',
  telefone: '(11) 98844-9534',
  email: 'vendas@fortificafixadores.com.br',
  instagram: 'https://www.instagram.com/fortificafixadores',
  horario: 'Seg a Sex, 8h às 18h',
};

// Contatos editados na área admin (aba CONFIGURACOES da planilha) substituem os padrões.
const cfg = (typeof __PLANILHA_CONFIG__ !== 'undefined' ? __PLANILHA_CONFIG__ : {}) as Record<string, string>;
const limpo = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export const SITE = {
  ...DEFAULTS,
  whatsapp: (limpo(cfg.whatsapp) ?? DEFAULTS.whatsapp).replace(/\D/g, ''),
  telefone: limpo(cfg.telefone) ?? DEFAULTS.telefone,
  email: limpo(cfg.email) ?? DEFAULTS.email,
  instagram: limpo(cfg.instagram) ?? DEFAULTS.instagram,
  horario: limpo(cfg.horario) ?? DEFAULTS.horario,
};

// Identificação exigida para quem vende pela internet (Decreto 7.962/2013): aparece no rodapé.
export const EMPRESA = { cnpj: '70.475.996/0001-77' };

export const waLink = (texto = 'Olá! Gostaria de mais informações sobre os produtos da Fortifica Fixadores.') =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(texto)}`;
