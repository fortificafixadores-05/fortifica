// ATENÇÃO (10/12): os códigos agora são os próprios da Fortifica (src/data/codigos.ts). Este gerador monta
// os códigos antigos da lista do ERP; não rode de novo sem adaptar, senão variantes.json volta ao código antigo.
// Gera as variantes do site (bitola × comprimento × acabamento → código) a partir da lista de itens do
// sistema (ERP), para o site mostrar só o que existe lá e com o código idêntico.
//
// Uso: node tools/gerar-variantes-erp.mjs <lista-itens-erp.tsv> [pasta-do-sql]
//   - grava src/data/variantes.json (catálogo embutido do site)
//   - se [saida-sql] for dado, grava o SQL de carga do banco: itens do sistema (catalogo_itens),
//     código base, opções e variantes de cada produto do site. Esse SQL leva a lista inteira, então
//     fica fora do repositório (o repositório é público).
//
// Regra do código no sistema: base + bitola + comprimento em mm (3 dígitos, polegada arredondada para baixo)
// + acabamento (GF galvanizado a fogo, ZB zincado branco, EN enegrecido, PO polido; inox sem sufixo).
// Acabamentos por linha (pedido do Vitor, 09/12), em todas as medidas: enegrecido na linha A325 e no conjunto dela
// (A194 2H, F436) e na barra B7; polido em A307, DIN 933, nos conjuntos deles (A563, A994, DIN 934, DIN 125) e na
// barra 1010/20; zincado em todas as linhas menos a barra B7 e o inox. Bicromatizado não entra no site.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [, , tsv, saidaSql] = process.argv;
// comprimentos de antes do site: continuam em todas as bitolas (Vitor, 09/12)
const PRODS_JSON = JSON.parse(readFileSync(new URL('../src/data/produtos.json', import.meta.url), 'utf8'));
if (!tsv) {
  console.error('uso: node tools/gerar-variantes-erp.mjs <lista-itens-erp.tsv> [saida-sql]');
  process.exit(1);
}

const linhas = readFileSync(tsv, 'utf8').split(/\r?\n/).slice(1);
const itens = [];
for (const l of linhas) {
  const [codigo, desc] = l.split('\t').map((s) => (s ?? '').trim());
  if (!codigo || !desc) continue; // linha sem descrição não é item (ex.: recado no fim da planilha)
  itens.push({ codigo, desc });
}

// ---------- medidas
const POL = { '05': '3/16"', '06': '1/4"', '07': '5/16"', '09': '3/8"', 11: '7/16"', 12: '1/2"', 14: '9/16"', 15: '5/8"', 19: '3/4"', 22: '7/8"', 25: '1"',
  28: '1-1/8"', 31: '1-1/4"', 35: '1-3/8"', 36: '1-3/8"', 38: '1-1/2"', 41: '1-5/8"', 44: '1-3/4"', 50: '2"', 57: '2-1/4"', 63: '2-1/2"' };
const fracao = (oitavos) => {
  const int = Math.floor(oitavos / 8);
  let n = oitavos % 8, d = 8;
  while (n && n % 2 === 0) { n /= 2; d /= 2; }
  const f = n ? `${n}/${d}` : '';
  return `${int && f ? `${int}-${f}` : int || f}"`;
};
const COMP = new Map(); // mm (3 dígitos) → comprimento em polegada
for (let o = 2; o <= 8 * 24; o++) {
  const mm = o * 3.175;
  const baixo = String(Math.floor(mm + 1e-9)).padStart(3, '0');
  if (!COMP.has(baixo)) COMP.set(baixo, fracao(o));
}
for (let o = 2; o <= 8 * 24; o++) {
  const perto = String(Math.round(3.175 * o)).padStart(3, '0'); // alguns itens antigos arredondam (5/8" = 016)
  if (!COMP.has(perto)) COMP.set(perto, fracao(o));
}
const polMm = (s) => s.replace('"', '').split('-').reduce((t, p) => t + (p.includes('/') ? Number(p.split('/')[0]) / Number(p.split('/')[1]) : Number(p)), 0) * 25.4;
const metr = (dd) => `M${Number(dd)}`;
const ACAB = { GF: 'Galvanizado a Fogo', ZB: 'Zincado Branco', EN: 'Enegrecido', PO: 'Polido', '': 'Inox Polido' };
const ORDEM_ACAB = Object.values(ACAB);

// ---------- produtos do site → padrão do código no sistema
// [id, base no sistema, regex, tipo de medida, filtro na descrição]
const A = '(GF|ZB|EN)';
const P = '(GF|ZB|PO)';
const PRODUTOS = [
  ['a325-rp', 'A325', new RegExp(`^A325(\\d\\d)(\\d{3})${A}$`), 'pol', (d) => !/ROSCA TOTAL/.test(d)],
  ['a325-rt', 'A325RI', new RegExp(`^A325RI(\\d\\d)(\\d{3})${A}$`), 'pol'],
  ['a307', 'A307', new RegExp(`^A307(\\d\\d)(\\d{3})${P}$`), 'pol'],
  ['parafuso-inox', 'A307304', /^A307304(\d\d)(\d{3})()$/, 'pol'],
  ['parafuso-din933-5-8', '93358', new RegExp(`^93358M(\\d\\d)(\\d{3})${P}$`), 'met'],
  ['parafuso-din933-8-8', '93388', new RegExp(`^93388M(\\d\\d)(\\d{3})${P}$`), 'met'],
  ['barra-1020', 'B165', /^B165(\d\d)(1000|3000)(GF|ZB|PO)$/, 'barra'],
  ['barra-b7', 'B165B7', /^B165B7(\d\d)(1000|3000)(GF|ZB|EN)$/, 'barra'],
  ['barra-inox', 'B165304', /^B165304(\d\d)(1000|3000)()$/, 'barra'],
  ['a194-2h', 'A1942H', new RegExp(`^A1942H(\\d\\d)${A}$`), 'pol'],
  ['a563', '563', new RegExp(`^563(\\d\\d)${P}$`), 'pol'],
  ['porca-din934-5-8', '934CL6', new RegExp(`^934CL6M(\\d\\d)${P}$`), 'met'],
  ['porca-din934-8-8', '934CL8', new RegExp(`^934CL8M(\\d\\d)${P}$`), 'met'],
  ['porca-inox', '563304', /^563304(\d\d)()$/, 'pol'],
  ['f436', 'F436', new RegExp(`^F436(\\d\\d)${A}$`), 'pol'],
  ['a994-lisa', '994', new RegExp(`^994(\\d\\d)${P}$`), 'pol'],
  ['arruela-din125', '125A', new RegExp(`^125AM(\\d\\d)${P}$`), 'met'],
  ['arruela-inox', '994304', /^994304(\d\d)()$/, 'pol'],
];

const variantes = {}; // id → [bitola, comprimento, acabamento, código][]
const avisos = [];
const novos = [];
// Acabamento que vale para todas as medidas da linha (Vitor, 09/12)
const TODAS = {
  'a325-rp': ['GF', 'ZB', 'EN'], 'a325-rt': ['GF', 'ZB', 'EN'], 'a194-2h': ['GF', 'ZB', 'EN'], f436: ['GF', 'ZB', 'EN'],
  a307: ['GF', 'ZB', 'PO'], 'parafuso-din933-5-8': ['GF', 'ZB', 'PO'], 'parafuso-din933-8-8': ['GF', 'ZB', 'PO'],
  a563: ['GF', 'ZB', 'PO'], 'a994-lisa': ['GF', 'ZB', 'PO'], 'porca-din934-5-8': ['GF', 'ZB', 'PO'], 'porca-din934-8-8': ['GF', 'ZB', 'PO'],
  'arruela-din125': ['GF', 'ZB', 'PO'], 'barra-1020': ['GF', 'ZB', 'PO'], 'barra-b7': ['GF', 'EN'], // Vitor: cada linha com os mesmos acabamentos em toda medida; zincado em todas menos a B7
};
const DESC_ACAB = { EN: 'ENEG', PO: 'POL', ZB: 'ZB', GF: 'GF' }; // itens que não estão na lista e entram no sistema (enegrecido A325)
for (const [id, , re, tipo, filtro] of PRODUTOS) {
  const lista = [];
  for (const { codigo, desc } of itens) {
    const m = codigo.match(re);
    if (!m || (filtro && !filtro(desc))) continue;
    const temComp = m.length === 4;
    const [dd, cc, ac] = temComp ? [m[1], m[2], m[3]] : [m[1], '', m[2]];
    const bitola = tipo === 'met' ? metr(dd) : POL[dd];
    let comp = '';
    if (temComp) comp = tipo === 'met' ? String(Number(cc)) : tipo === 'barra' ? (cc === '1000' ? '1 Metro' : '3 Metros') : COMP.get(cc);
    if (!bitola || (temComp && !comp)) { avisos.push(`${codigo} (${desc}): medida não reconhecida`); continue; }
    lista.push([bitola, comp, ACAB[ac], codigo]);
  }
  const mmB = (b) => (b.startsWith('M') ? Number(b.slice(1)) : polMm(b));
  const mmC = (c) => (!c ? 0 : /Metro/.test(c) ? parseFloat(c) : /"$/.test(c) ? polMm(c) : Number(c));
  // Vitor (09/12): o acabamento da linha vale para todas as medidas dela. A medida que não tem esse acabamento
  // na lista ganha o código pela regra do sistema e vira item novo no painel (descrição do irmão, com o acabamento trocado).
  for (const ac of TODAS[id] ?? []) {
    const medidas = new Map();
    for (const v of lista) if (!medidas.has(`${v[0]}|${v[1]}`)) medidas.set(`${v[0]}|${v[1]}`, v);
    for (const [chave, v] of medidas) {
      if (lista.some((x) => `${x[0]}|${x[1]}` === chave && x[2] === ACAB[ac])) continue;
      const codigo = v[3].replace(/(GF|ZB|EN|PO)$/, '') + ac;
      const irmao = itens.find((i) => i.codigo === v[3]) ?? novos.find((i) => i.codigo === v[3]);
      const desc = irmao.desc.replace(/\s+(GF OVER|GF|ZB|FOGO|BC|BICRO|ENEG|ENG|EN|POLIDO|POL)\s*$/i, '') + ' ' + DESC_ACAB[ac];
      if (!itens.some((i) => i.codigo === codigo) && !novos.some((i) => i.codigo === codigo)) novos.push({ codigo, desc });
      lista.push([v[0], v[1], ACAB[ac], codigo]);
    }
  }
  lista.sort((a, b) => mmB(a[0]) - mmB(b[0]) || mmC(a[1]) - mmC(b[1]) || ORDEM_ACAB.indexOf(a[2]) - ORDEM_ACAB.indexOf(b[2]));
  variantes[id] = lista;
}

writeFileSync(new URL('../src/data/variantes.json', import.meta.url), JSON.stringify(variantes) + '\n');
for (const [id, l] of Object.entries(variantes)) console.log(`${id.padEnd(22)} ${l.length} variantes`);
console.log(`${novos.length} itens novos (acabamento da linha em medida fora da lista)`);
avisos.forEach((a) => console.warn('aviso:', a));

if (saidaSql) {
  // O editor de SQL do Supabase falha com arquivo grande ("Unable to reach the server"): a carga sai em partes
  // pequenas, cada uma independente. saidaSql é uma pasta; rode as partes em ordem (01, 02, ...).
  mkdirSync(saidaSql, { recursive: true });
  const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
  const CTX = `(select o.id as organization_id, w.id as wallet_id, coalesce(w.owner_id, m.user_id) as owner_id
  from public.organizations o
  join lateral (select * from public.wallets w where w.organization_id = o.id order by w.created_at limit 1) w on true
  left join lateral (select user_id from public.organization_members m where m.organization_id = o.id and m.role = 'owner' limit 1) m on true
  where exists (select 1 from public.catalogo_produtos p where p.organization_id = o.id)
  limit 1)`;
  const partes = [];
  const pedaco = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

  const todos = [...itens, ...novos];
  for (const bloco of pedaco(todos, 400)) {
    partes.push(`-- Itens do sistema (código e descrição idênticos à lista; preço a preencher no painel)
insert into public.catalogo_itens (codigo, descricao, unidade, preco_venda, ativo, wallet_id, organization_id, owner_id)
select v.codigo, v.descricao, 'PC', 0, true, c.wallet_id, c.organization_id, c.owner_id
from ${CTX} c, (values
${bloco.map((i) => `  (${q(i.codigo)}, ${q(i.desc)})`).join(',\n')}
) as v(codigo, descricao)
on conflict (wallet_id, codigo) do update set descricao = excluded.descricao, ativo = true, updated_at = now();`);
  }

  const ids = Object.keys(variantes).map(q).join(', ');
  const L = ['-- Código base dos produtos do site igual ao do sistema'];
  for (const [id, base] of PRODUTOS) L.push(`update public.catalogo_produtos set codigo_base = ${q(base)} where id = ${q(id)};`);
  L.push('\n-- Opções (bitola, comprimento, acabamento) = só o que existe no sistema');
  L.push(`delete from public.catalogo_opcoes where produto_id in (${ids});`);
  const ops = [];
  for (const [id, l] of Object.entries(variantes)) {
    const uniq = (k) => [...new Set(l.map((v) => v[k]))];
    uniq(0).forEach((v, i) => ops.push(`(${q(id)}, 'bitola', ${q(v)}, ${i})`));
    const mmC = (c) => (/Metro/.test(c) ? parseFloat(c) : /"$/.test(c) ? polMm(c) : Number(c));
    const antigos = l.some((v) => v[1]) ? (PRODS_JSON.find((p) => p.id === id)?.configurableOptions?.lengths ?? []) : [];
    [...new Set([...uniq(1), ...antigos])].filter(Boolean).sort((a, b) => (mmC(a) || 1e9) - (mmC(b) || 1e9)).forEach((v, i) => ops.push(`(${q(id)}, 'comprimento', ${q(v)}, ${i})`));
    if (false) uniq(1).filter(Boolean).sort((a, b) => mmC(a) - mmC(b)).forEach((v, i) => ops.push(`(${q(id)}, 'comprimento', ${q(v)}, ${i})`));
    uniq(2).sort((a, b) => ORDEM_ACAB.indexOf(a) - ORDEM_ACAB.indexOf(b)).forEach((v, i) => ops.push(`(${q(id)}, 'acabamento', ${q(v)}, ${i})`));
  }
  L.push(`insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values\n${ops.join(',\n')}\non conflict (produto_id, tipo, valor) do update set ordem = excluded.ordem;`);
  L.push('\n-- Variantes antigas desses produtos saem; as novas entram nas próximas partes');
  L.push(`delete from public.catalogo_variantes where produto_id in (${ids});`);
  partes.push(L.join('\n'));

  const vs = [];
  for (const [id, l] of Object.entries(variantes)) for (const [b, c, a, cod] of l) vs.push(`(${q(id)}, ${q(b)}, ${q(c)}, ${q(a)}, ${q(cod)})`);
  for (const bloco of pedaco(vs, 400)) {
    partes.push(`-- Variantes do site ligadas ao item do sistema
insert into public.catalogo_variantes (produto_id, bitola, comprimento, acabamento, codigo, ncm, catalogo_item_id)
select v.produto_id, v.bitola, v.comprimento, v.acabamento, v.codigo, '73181500', i.id
from (values
${bloco.join(',\n')}
) as v(produto_id, bitola, comprimento, acabamento, codigo)
left join ${CTX} c on true
left join public.catalogo_itens i on i.wallet_id = c.wallet_id and i.codigo = v.codigo
on conflict (codigo) do update set produto_id = excluded.produto_id, bitola = excluded.bitola, comprimento = excluded.comprimento,
  acabamento = excluded.acabamento, catalogo_item_id = excluded.catalogo_item_id, ativo = true;`);
  }
  partes.push(`-- Conferência (só leitura)
select (select count(*) from public.catalogo_itens) as itens,
       (select count(*) from public.catalogo_variantes) as variantes,
       (select count(*) from public.catalogo_variantes where catalogo_item_id is null) as variantes_sem_item;`);

  const total = partes.length;
  partes.forEach((sql, i) => {
    const n = String(i + 1).padStart(2, '0');
    writeFileSync(`${saidaSql}/parte-${n}.sql`,
      `-- Carga Fortifica, parte ${i + 1} de ${total}. Gerada por tools/gerar-variantes-erp.mjs. Rode depois da migração\n-- 20261209150000_variantes_no_site.sql e na ordem das partes. Pode rodar de novo: atualiza sem duplicar.\n${sql}\n`);
  });
  console.log(`SQL: ${saidaSql}/parte-01..${String(total).padStart(2, '0')}.sql (${itens.length} itens da lista + ${novos.length} novos, ${vs.length} variantes)`);
}
