// Gera supabase/seed/catalogo_carga.sql a partir do catálogo atual do site
// (src/data/produtos.json + src/data/kits.ts + contatos de src/data/site.ts).
// Uso: node tools/gerar-carga-catalogo.mjs
// Rodar o SQL gerado no Supabase do Fortifica Gestão depois da migração do catálogo.
// Pode rodar mais de uma vez: atualiza o que já existe.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const raiz = new URL('..', import.meta.url);
const produtos = JSON.parse(readFileSync(new URL('src/data/produtos.json', raiz), 'utf8'));
const kitsTs = readFileSync(new URL('src/data/kits.ts', raiz), 'utf8');
const siteTs = readFileSync(new URL('src/data/site.ts', raiz), 'utf8');

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${(a || []).map(q).join(', ')}]::text[]`;
const json = (v) => `${q(JSON.stringify(v ?? []))}::jsonb`;

// Kits: lê o array literal de kits.ts sem executar TypeScript.
const blocoKits = kitsTs.slice(kitsTs.indexOf('KITS_PADRAO'), kitsTs.indexOf('];', kitsTs.indexOf('KITS_PADRAO')) + 1);
const kits = Function(`return ${blocoKits.slice(blocoKits.indexOf('['))}`)();

// Contatos padrão de site.ts.
const contato = (chave) => (siteTs.match(new RegExp(`${chave}:\\s*'([^']*)'`)) || [])[1] || '';
const contatos = ['whatsapp', 'telefone', 'email', 'instagram', 'horario'].map((c) => [c, contato(c)]);

const L = [];
L.push('-- Gerado por tools/gerar-carga-catalogo.mjs. Não editar à mão.');
L.push('-- Carga inicial do catálogo do site no Fortifica Gestão (cópia separada do CRM1, uma empresa só).');
L.push('begin;');
L.push('');
L.push('do $$ begin');
L.push("  if (select count(*) from public.organizations) <> 1 then");
L.push("    raise exception 'Esperava exatamente 1 empresa em organizations; ajuste o organization_id da carga.';");
L.push('  end if;');
L.push('end $$;');
L.push('');
L.push('create temporary table _org on commit drop as select id from public.organizations limit 1;');
L.push('');

produtos.forEach((p, i) => {
  L.push(`insert into public.catalogo_produtos (id, organization_id, linha, nome, codigo_base, descricao_curta, descricao_completa, imagem, info_tecnica, aplicacoes, relacionados, ativo, ordem)`);
  L.push(`select ${q(p.id)}, id, ${q(p.productType)}, ${q(p.name)}, ${q(p.baseCode || '')}, ${q(p.shortDescription || '')}, ${q(p.longDescription || '')}, ${q(p.image || '')}, ${json(p.technicalInfo)}, ${arr(p.applicationsList)}, ${arr(p.relatedProducts)}, ${p.active === false ? 'false' : 'true'}, ${i * 10} from _org`);
  L.push(`on conflict (id) do update set linha = excluded.linha, nome = excluded.nome, codigo_base = excluded.codigo_base, descricao_curta = excluded.descricao_curta, descricao_completa = excluded.descricao_completa, imagem = excluded.imagem, info_tecnica = excluded.info_tecnica, aplicacoes = excluded.aplicacoes, relacionados = excluded.relacionados, ativo = excluded.ativo, ordem = excluded.ordem;`);
  L.push(`delete from public.catalogo_opcoes where produto_id = ${q(p.id)};`);
  const o = p.configurableOptions || {};
  const linhas = [];
  [['bitola', o.diameters], ['comprimento', o.lengths], ['acabamento', o.finishes]].forEach(([tipo, valores]) =>
    (valores || []).forEach((v, k) => linhas.push(`(${q(p.id)}, '${tipo}', ${q(v)}, ${k})`)),
  );
  if (linhas.length) L.push(`insert into public.catalogo_opcoes (produto_id, tipo, valor, ordem) values\n  ${linhas.join(',\n  ')};`);
  L.push('');
});

kits.forEach((k, i) => {
  const [parafuso, arruela, porca] = k.ids;
  L.push(`insert into public.catalogo_kits (id, organization_id, nome, parafuso_id, arruela_id, porca_id, bitola_padrao, nota, ordem)`);
  L.push(`select ${q(k.id)}, id, ${q(k.rotulo)}, ${q(parafuso)}, ${q(arruela)}, ${q(porca)}, ${q(k.padrao)}, ${q(k.nota)}, ${i * 10} from _org`);
  L.push(`on conflict (id) do update set nome = excluded.nome, parafuso_id = excluded.parafuso_id, arruela_id = excluded.arruela_id, porca_id = excluded.porca_id, bitola_padrao = excluded.bitola_padrao, nota = excluded.nota, ordem = excluded.ordem;`);
});
L.push('');

contatos.forEach(([chave, valor]) => {
  L.push(`insert into public.site_config (organization_id, chave, valor) select id, ${q(chave)}, ${q(valor)} from _org on conflict (organization_id, chave) do nothing;`);
});
L.push('');
L.push('commit;');

mkdirSync(new URL('supabase/seed/', raiz), { recursive: true });
writeFileSync(new URL('supabase/seed/catalogo_carga.sql', raiz), L.join('\n') + '\n');
console.log(`Carga gerada: ${produtos.length} produtos, ${kits.length} conjuntos, ${contatos.length} contatos.`);
