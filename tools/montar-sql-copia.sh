#!/usr/bin/env bash
# Junta num arquivo só o banco do CRM1 (na ordem certa) + o catálogo do site,
# para criar a CÓPIA SEPARADA do Fortifica Gestão num projeto Supabase novo.
# Uso: tools/montar-sql-copia.sh /caminho/do/CRM1
set -euo pipefail
CRM=${1:?informe a pasta do CRM1}
SAIDA="$(dirname "$0")/../supabase/copia/01_banco.sql"
{
  echo "-- Fortifica Gestão · banco completo da cópia separada do CRM1"
  echo "-- Gerado por tools/montar-sql-copia.sh a partir de $(git -C "$CRM" rev-parse --short HEAD) do CRM1."
  echo "-- Rodar UMA VEZ num projeto Supabase NOVO (nunca no projeto do CRM1 do dia a dia)."
  echo
  echo "do \$\$ begin"
  echo "  if to_regclass('public.orcamentos') is not null then"
  echo "    raise exception 'Este banco já tem tabelas do CRM. Use um projeto Supabase novo.';"
  echo "  end if;"
  echo "end \$\$;"
  echo
  echo "create extension if not exists \"uuid-ossp\" schema extensions;"
  echo "create or replace function public.handle_updated_at() returns trigger language plpgsql as \$\$ begin new.updated_at = now(); return new; end \$\$;"
  arq() { echo; echo "-- ===================================================== $1"; cat "$CRM/$1"; echo; }
  arq supabase/migrations/00000000000000_clean_schema.sql
  arq sql/multiempresa_fase1.sql
  echo "alter table public.organization_members add column if not exists status text default 'active';"
  echo "alter table public.group_members add column if not exists status text default 'active';"
  echo "alter table public.group_members add column if not exists removed_at timestamptz;"
  for f in sql/multiempresa_fase2_migration.sql sql/multiempresa_fase3_rls_preparacao.sql sql/multiempresa_fase4_rls_ativacao.sql \
           sql/multiempresa_fase5_groups_rls.sql sql/multiempresa_fase6_org_details.sql sql/multiempresa_fase7_account_type.sql \
           sql/multiempresa_fase8_rls_final.sql sql/perfil_fase9_fix.sql; do arq "$f"; done
  for f in $(cd "$CRM" && ls supabase/migrations/2026*.sql); do arq "$f"; done
  echo; echo "-- ===================================================== catálogo do site (repo fortifica)"
  cat "$(dirname "$0")/../supabase/migrations/20261209000000_catalogo_site.sql"
} > "$SAIDA"
echo "Gerado: $SAIDA ($(wc -l < "$SAIDA") linhas)"
