// Gera o SQL que grava artigos do blog já PUBLICADOS, com data de publicação (agendada ou não).
// Regra combinada com o Vitor: do 5º artigo em diante o Claude publica direto e avisa.
//   node tools/gerar-sql-blog-agendado.mjs agenda.json saida.sql
// agenda.json: [{ "arquivo": "torque-a325.md", "data": "agora" | "2026-12-14T10:00:00Z" }, ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [agendaArq, saida] = process.argv.slice(2);
const agenda = JSON.parse(readFileSync(agendaArq, 'utf8'));
const lerPost = (arquivo) => {
  const txt = readFileSync(join('supabase/blog', arquivo), 'utf8');
  const m = txt.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${arquivo}: falta o cabeçalho ---`);
  const meta = Object.fromEntries(m[1].split('\n').map((l) => {
    const i = l.indexOf(':');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, '$1')];
  }));
  return { ...meta, produtos: (meta.produtos || '').split(',').map((s) => s.trim()).filter(Boolean), conteudo: m[2].trim() + '\n' };
};
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const arr = (a) => `array[${a.map(q).join(', ')}]::text[]`;
const linhas = agenda.map(({ arquivo, data }, n) => {
  const p = lerPost(arquivo);
  // "agora": um minuto de diferença entre eles para a ordem do blog seguir a lista.
  const quando = data === 'agora' ? `now() - interval '${n} minutes'` : `${q(data)}::timestamptz`;
  return `  (${q(p.slug)}, ${q(p.titulo)}, ${q(p.resumo)}, ${q(p.conteudo)}, ${arr(p.produtos)}, ${q(p.palavra_chave || '')}, ${quando})`;
});
const sql = `-- Artigos do blog publicados/agendados (gerado por tools/gerar-sql-blog-agendado.mjs).
-- Data no futuro = agendado: some do site até a data; no dia, o painel publica o site sozinho.
-- Rodar de novo não duplica nem altera artigo que já existe.
with _org as (select id from public.organizations limit 1)
insert into public.blog_posts (organization_id, slug, titulo, resumo, conteudo, produtos, palavra_chave, status, publicado_em)
select _org.id, v.slug, v.titulo, v.resumo, v.conteudo, v.produtos, v.palavra_chave, 'publicado', v.publicado_em
from _org, (values
${linhas.join(',\n')}
) as v(slug, titulo, resumo, conteudo, produtos, palavra_chave, publicado_em)
on conflict (organization_id, slug) do nothing;

select slug, status, publicado_em at time zone 'America/Sao_Paulo' as no_ar_em
from public.blog_posts order by publicado_em desc;
`;
writeFileSync(saida, sql);
console.log(`${linhas.length} artigos em ${saida}`);
