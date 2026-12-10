// Gera o SQL que coloca os artigos de supabase/blog/*.md no banco como "revisao"
// (aparecem na aba Site > Blog do Fortifica Gestão para aprovar).
//   node tools/gerar-sql-blog.mjs                 -> supabase/copia/04_blog_carga.sql
//   node tools/gerar-sql-blog.mjs --json arq.json -> JSON "publicado" só para testar o layout
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const pasta = 'supabase/blog';
const lerPost = (arquivo) => {
  const txt = readFileSync(join(pasta, arquivo), 'utf8');
  const m = txt.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${arquivo}: falta o cabeçalho ---`);
  const meta = Object.fromEntries(
    m[1].split('\n').map((l) => {
      const i = l.indexOf(':');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, '$1')];
    }),
  );
  return {
    slug: meta.slug,
    titulo: meta.titulo,
    resumo: meta.resumo,
    palavra_chave: meta.palavra_chave || '',
    produtos: (meta.produtos || '').split(',').map((s) => s.trim()).filter(Boolean),
    conteudo: m[2].trim() + '\n',
  };
};
const posts = readdirSync(pasta).filter((f) => f.endsWith('.md')).sort().map(lerPost);

const i = process.argv.indexOf('--json');
if (i > 0) {
  const agora = Date.now();
  const json = posts.map((p, n) => ({ ...p, autor: 'Equipe Fortifica', publicado_em: new Date(agora - n * 86400000).toISOString(), atualizado_em: null }));
  writeFileSync(process.argv[i + 1], JSON.stringify(json, null, 2));
  console.log(`${posts.length} artigos em ${process.argv[i + 1]}`);
  process.exit(0);
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const arr = (a) => `array[${a.map(q).join(', ')}]::text[]`;
let sql = `-- Artigos do blog para revisão (gerado por tools/gerar-sql-blog.mjs). Rode no SQL Editor do Supabase.
-- Entram como "revisao": não aparecem no site até alguém aprovar na aba Site > Blog do painel.
-- Rodar de novo não apaga nada. Artigo já publicado só tem a lista de produtos atualizada.
with _org as (select id from public.organizations limit 1)
insert into public.blog_posts (organization_id, slug, titulo, resumo, conteudo, produtos, palavra_chave, status)
select _org.id, v.slug, v.titulo, v.resumo, v.conteudo, v.produtos, v.palavra_chave, 'revisao'
from _org, (values
`;
sql += posts
  .map((p) => `  (${q(p.slug)}, ${q(p.titulo)}, ${q(p.resumo)}, ${q(p.conteudo)}, ${arr(p.produtos)}, ${q(p.palavra_chave)})`)
  .join(',\n');
sql += `
) as v(slug, titulo, resumo, conteudo, produtos, palavra_chave)
on conflict (organization_id, slug) do update
  -- Artigo já publicado: só a lista de produtos (e a imagem de capa) acompanha o arquivo.
  set titulo = case when public.blog_posts.status = 'publicado' then public.blog_posts.titulo else excluded.titulo end,
      resumo = case when public.blog_posts.status = 'publicado' then public.blog_posts.resumo else excluded.resumo end,
      conteudo = case when public.blog_posts.status = 'publicado' then public.blog_posts.conteudo else excluded.conteudo end,
      palavra_chave = case when public.blog_posts.status = 'publicado' then public.blog_posts.palavra_chave else excluded.palavra_chave end,
      produtos = excluded.produtos;
`;
writeFileSync('supabase/copia/04_blog_carga.sql', sql);
console.log(`${posts.length} artigos em supabase/copia/04_blog_carga.sql`);
