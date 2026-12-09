-- Fortifica Gestão · banco completo da cópia separada do CRM1
-- Gerado por tools/montar-sql-copia.sh a partir de 4bcecae do CRM1.
-- Rodar UMA VEZ num projeto Supabase NOVO (nunca no projeto do CRM1 do dia a dia).

do $$ begin
  if to_regclass('public.orcamentos') is not null then
    raise exception 'Este banco já tem tabelas do CRM. Use um projeto Supabase novo.';
  end if;
end $$;

create extension if not exists "uuid-ossp" schema extensions;
create or replace function public.handle_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ===================================================== supabase/migrations/00000000000000_clean_schema.sql
-- CLEAN SCHEMA CONSOLIDATED
-- supabase/migrations/00000000000000_clean_schema.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nome TEXT,
    email TEXT,
    avatar_url TEXT,
    anexos JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. WALLETS
CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    cnpj TEXT,
    cep TEXT,
    logradouro TEXT,
    numero TEXT,
    bairro TEXT,
    cidade TEXT
);

-- 3. GROUPS
CREATE TABLE IF NOT EXISTS public.groups (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    admin_id UUID REFERENCES auth.users(id), -- Added in recent updates
    access_code TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. GROUP MEMBERS
CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member',
    status TEXT DEFAULT 'active', -- 'active' or 'removed'
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    can_edit BOOLEAN DEFAULT TRUE,
    can_delete BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    removed_at TIMESTAMP WITH TIME ZONE
);

-- 5. CLIENTES
CREATE TABLE IF NOT EXISTS public.clientes (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    cod TEXT UNIQUE,
    razao TEXT,
    nome_fantasia TEXT,
    cnpj TEXT,
    cep TEXT,
    logradouro TEXT,
    numero TEXT,
    bairro TEXT,
    cidade TEXT,
    uf TEXT,
    contato TEXT,
    telefone TEXT,
    telefone_fixo TEXT,
    celular TEXT,
    email TEXT,
    tipo TEXT DEFAULT 'OUTROS',
    situacao TEXT DEFAULT 'Ativo',
    observacoes TEXT,
    next_contact_date TIMESTAMP WITH TIME ZONE,
    anexos JSONB DEFAULT '[]'::jsonb,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. CARTEIRA
CREATE TABLE IF NOT EXISTS public.carteira (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    cod TEXT,
    razao TEXT,
    uf TEXT,
    tipo TEXT DEFAULT 'OUTROS',
    situacao TEXT DEFAULT 'Prospect',
    ultimaComp TEXT DEFAULT '-',
    diasSl INTEGER DEFAULT 0,
    anotacao TEXT,
    contato TEXT,
    telefone TEXT,
    telefone_fixo TEXT,
    celular TEXT,
    email TEXT,
    cnpj TEXT,
    cep TEXT,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    next_contact_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. ORCAMENTOS
CREATE TABLE IF NOT EXISTS public.orcamentos (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    numOrcamento TEXT UNIQUE,
    cod TEXT,
    razao TEXT,
    contato TEXT,
    telefone TEXT,
    telefone_fixo TEXT,
    celular TEXT,
    valor NUMERIC DEFAULT 0,
    data DATE,
    status TEXT DEFAULT 'EM ABERTO',
    registro TEXT,
    anexos JSONB DEFAULT '[]'::jsonb,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. PEDIDOS
CREATE TABLE IF NOT EXISTS public.pedidos (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    numPedido TEXT UNIQUE,
    cod TEXT,
    razao TEXT,
    nome_fantasia TEXT,
    contato TEXT,
    telefone TEXT,
    telefone_fixo TEXT,
    celular TEXT,
    valor NUMERIC DEFAULT 0,
    comissao NUMERIC DEFAULT 0,
    data DATE,
    data_faturamento DATE,
    status TEXT DEFAULT 'Aprovado',
    observacoes TEXT,
    anexos JSONB DEFAULT '[]'::jsonb,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. CHAMADAS
CREATE TABLE IF NOT EXISTS public.chamadas (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    cod TEXT,
    data DATE,
    anotacao TEXT,
    tipo TEXT DEFAULT 'LIGAÇÃO',
    contato_nome TEXT,
    next_contact_date DATE,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    created_by UUID REFERENCES auth.users(id),
    created_by_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. PERFIL
CREATE TABLE IF NOT EXISTS public.perfil (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    owner_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    nome TEXT,
    email TEXT,
    meta NUMERIC DEFAULT 0,
    comissao NUMERIC DEFAULT 0,
    imposto NUMERIC DEFAULT 0,
    anexos JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. RASCUNHOS
CREATE TABLE IF NOT EXISTS public.rascunhos (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    color TEXT,
    title TEXT,
    folder TEXT DEFAULT 'Geral',
    is_pinned BOOLEAN DEFAULT FALSE,
    order_index BIGINT DEFAULT 0,
    reminder_date DATE,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. ACTIVITY LOGS
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id),
    user_name TEXT,
    action TEXT NOT NULL, -- 'CREATE', 'UPDATE', 'DELETE'
    table_name TEXT,
    entity_type TEXT,
    entity_id UUID,
    record_id TEXT,
    description TEXT,
    deleted_data TEXT, -- JSON string
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    read BOOLEAN DEFAULT FALSE,
    link TEXT,
    wallet_id UUID REFERENCES public.wallets(id) ON DELETE SET NULL,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- INDICES
CREATE INDEX IF NOT EXISTS idx_clientes_cod ON public.clientes(cod);
CREATE INDEX IF NOT EXISTS idx_clientes_cnpj ON public.clientes(cnpj);
CREATE INDEX IF NOT EXISTS idx_pedidos_numPedido ON public.pedidos(numPedido);
CREATE INDEX IF NOT EXISTS idx_orcamentos_numOrcamento ON public.orcamentos(numOrcamento);
CREATE INDEX IF NOT EXISTS idx_chamadas_cod ON public.chamadas(cod);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);

-- RLS POLICIES (DEPRECATED PATTERN - See docs/CURRENT_SUPABASE_SCHEMA_NOTES.md for corrected logic)
-- Some policies below may still compare wallet_id with group_id which is deprecated.

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carteira ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orcamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chamadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfil ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rascunhos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Public profiles view" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Profile self access" ON public.profiles FOR ALL USING (auth.uid() = id);

-- Basic Tables (Owner-only for simple tables)
CREATE POLICY "Owner access wallets" ON public.wallets FOR ALL USING (auth.uid() = owner_id);
CREATE POLICY "Owner access perfil" ON public.perfil FOR ALL USING (auth.uid() = owner_id);
CREATE POLICY "Owner access rascunhos" ON public.rascunhos FOR ALL USING (auth.uid() = owner_id);
CREATE POLICY "Owner access notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);

-- Collaboration Policies

-- Clientes (Global view if same group)
CREATE POLICY "Group members view shared clientes" ON public.clientes FOR SELECT
USING (
  auth.uid() = owner_id OR 
  EXISTS (
    SELECT 1 FROM group_members gm1
    WHERE gm1.user_id = auth.uid() 
    AND gm1.status = 'active'
    AND EXISTS (
      SELECT 1 FROM group_members gm2
      WHERE gm2.group_id = gm1.group_id 
      AND gm2.user_id = clientes.owner_id
    )
  )
);
CREATE POLICY "Owner manage clientes" ON public.clientes FOR ALL USING (auth.uid() = owner_id);

-- Tables linked to Wallet/Group
-- Carteira, Orcamentos, Pedidos, Chamadas
DO $$ 
DECLARE
    t TEXT;
BEGIN
    FOR t IN SELECT UNNEST(ARRAY['carteira', 'orcamentos', 'pedidos', 'chamadas']) LOOP
        EXECUTE format('CREATE POLICY "Group view shared %I" ON public.%I FOR SELECT USING (
            auth.uid() = owner_id OR 
            wallet_id IN (SELECT wallet_id FROM group_members WHERE user_id = auth.uid() AND status = ''active'') OR
            wallet_id IN (SELECT id FROM wallets WHERE owner_id = auth.uid())
        )', t, t);
        
        EXECUTE format('CREATE POLICY "Owner manage %I" ON public.%I FOR ALL USING (auth.uid() = owner_id)', t, t);
        
        EXECUTE format('CREATE POLICY "Group insert shared %I" ON public.%I FOR INSERT WITH CHECK (
            auth.uid() = owner_id OR 
            wallet_id IN (SELECT wallet_id FROM group_members WHERE user_id = auth.uid() AND status = ''active'') OR
            wallet_id IN (SELECT id FROM wallets WHERE owner_id = auth.uid())
        )', t, t);
    END LOOP;
END $$;

-- Groups and Members
CREATE POLICY "Members view shared groups" ON public.groups FOR SELECT
USING (
  owner_id = auth.uid() OR
  id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid() AND status = 'active')
);
CREATE POLICY "Owner manage groups" ON public.groups FOR ALL USING (auth.uid() = owner_id);

CREATE POLICY "Members view shared memberships" ON public.group_members FOR SELECT
USING (
  user_id = auth.uid() OR
  group_id IN (SELECT id FROM groups WHERE owner_id = auth.uid()) OR
  group_id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid() AND status = 'active')
);
CREATE POLICY "Admin manage memberships" ON public.group_members FOR ALL
USING (
  auth.uid() = owner_id OR
  EXISTS (SELECT 1 FROM public.groups WHERE id = group_id AND owner_id = auth.uid())
);

-- Activity Logs
CREATE POLICY "Relevant log view" ON public.activity_logs FOR SELECT
USING (
  auth.uid() = user_id OR 
  auth.uid() = owner_id OR
  EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = activity_logs.group_id AND gm.user_id = auth.uid() AND gm.status = 'active') OR
  EXISTS (SELECT 1 FROM groups g WHERE g.id = activity_logs.group_id AND g.owner_id = auth.uid())
);
CREATE POLICY "Any insert log" ON public.activity_logs FOR INSERT WITH CHECK (true);

-- Notify schema reload
NOTIFY pgrst, 'reload schema';


-- ===================================================== sql/multiempresa_fase1.sql
-- Tabela organizations
CREATE TABLE IF NOT EXISTS public.organizations (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    owner_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela organization_members
CREATE TABLE IF NOT EXISTS public.organization_members (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id uuid NOT NULL,
    role text NOT NULL CHECK (role IN ('owner', 'admin', 'seller', 'viewer')),
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS (opcional para esta fase, mas boa pŕatica)
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

alter table public.organization_members add column if not exists status text default 'active';
alter table public.group_members add column if not exists status text default 'active';
alter table public.group_members add column if not exists removed_at timestamptz;

-- ===================================================== sql/multiempresa_fase2_migration.sql
-- ============================================================================
-- MIGRAÇÃO FASE 2: MULTIEMPRESA (ESTRUTURA E DADOS LEGADOS) - BLOCOS MANUAIS
-- ============================================================================
-- AVISOS IMPORTANTES:
-- - Execute cada bloco separadamente no SQL Editor do Supabase.
-- - Verifique o retorno do SQL de validação ao final de cada bloco.
-- - Não alterar RLS atual nesta fase.
-- ============================================================================

-- ============================================================================
-- BLOCO 1 — Pré-validação
-- Apenas SELECTs de diagnóstico. Verifique o estado atual do seu banco.
-- ============================================================================

-- 1. Contar owner_id distintos principais (usuários que possuem dados)
SELECT COUNT(DISTINCT owner_id) as total_owners_distintos FROM (
    SELECT owner_id FROM public.wallets WHERE owner_id IS NOT NULL
    UNION SELECT owner_id FROM public.clientes WHERE owner_id IS NOT NULL
    UNION SELECT owner_id FROM public.carteira WHERE owner_id IS NOT NULL
    UNION SELECT owner_id FROM public.pedidos WHERE owner_id IS NOT NULL
    UNION SELECT owner_id FROM public.orcamentos WHERE owner_id IS NOT NULL
    UNION SELECT owner_id FROM public.chamadas WHERE owner_id IS NOT NULL
) AS dist_owners;

-- 2. Contar registros com owner_id NULL por tabela (identificar legados/globais que podem ficar órfãos)
SELECT 'wallets' as tabela, count(*) as null_owners FROM public.wallets WHERE owner_id IS NULL
UNION SELECT 'clientes', count(*) FROM public.clientes WHERE owner_id IS NULL
UNION SELECT 'pedidos', count(*) FROM public.pedidos WHERE owner_id IS NULL
UNION SELECT 'orcamentos', count(*) FROM public.orcamentos WHERE owner_id IS NULL
UNION SELECT 'carteira', count(*) FROM public.carteira WHERE owner_id IS NULL;

-- 3. Caso activity_logs exista, contar registros para ver a efetividade dos fallbacks
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'activity_logs') THEN
        EXECUTE 'SELECT count(wallet_id) as c_wallet_id, count(group_id) as c_group_id, count(owner_id) as c_owner_id, count(user_id) as c_user_id FROM public.activity_logs';
    END IF;
END $$;


-- ============================================================================
-- BLOCO 2 — Estrutura
-- Criação de tabelas, colunas organization_id, constraints e índices.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- A) Criar tabela organizations se não existir
CREATE TABLE IF NOT EXISTS public.organizations (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    owner_id uuid REFERENCES auth.users(id),
    created_at timestamptz DEFAULT now()
);

-- Adiciona UNIQUE caso a tabela já exista sem a constraint (idempotência e segurança)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_index i
        JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
        WHERE i.indrelid = 'public.organizations'::regclass
          AND i.indisunique = true
          AND a.attname = 'owner_id'
          AND i.indnatts = 1
    ) THEN
        ALTER TABLE public.organizations ADD CONSTRAINT organizations_owner_id_key UNIQUE (owner_id);
    END IF;
EXCEPTION WHEN duplicate_table OR duplicate_object OR undefined_table THEN
    -- Ignore se a constraint já existir com outro nome e causar conflito
END;
$$;

-- B) Criar tabela organization_members se não existir
CREATE TABLE IF NOT EXISTS public.organization_members (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    role text NOT NULL CHECK (role IN ('owner','admin','seller','viewer')),
    status text DEFAULT 'active',
    created_at timestamptz DEFAULT now(),
    UNIQUE(organization_id, user_id)
);

-- Habilitar RLS nas novas tabelas (sem políticas restritivas que quebrem legados por enquanto)
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
-- AVISO EXPLÍCITO: Essas tabelas ainda não possuem policies de acesso frontend nesta fase.
-- Não devem ser consultadas ativamente pelo app até a Fase 3.

-- C) Adicionar organization_id nullable nas tabelas existentes e D) Criar índices
DO $$
DECLARE
    tbl text;
BEGIN
    FOR tbl IN SELECT unnest(ARRAY[
        'wallets', 'clientes', 'carteira', 'pedidos', 
        'orcamentos', 'chamadas', 'rascunhos', 'activity_logs', 
        'groups', 'group_members'
    ]) LOOP
        -- Adiciona a coluna se a tabela existir
        EXECUTE format('
            DO $inner$ 
            BEGIN 
                IF EXISTS (SELECT FROM pg_tables WHERE schemaname = ''public'' AND tablename = %L) THEN
                    ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id);
                    CREATE INDEX IF NOT EXISTS idx_%I_organization_id ON public.%I(organization_id);
                END IF;
            END $inner$;', tbl, tbl, tbl, tbl);
    END LOOP;

    -- Garantir que a tabela wallets possua created_by e created_by_name
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'wallets') THEN
        ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id);
        ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS created_by_name text;
    END IF;
END
$$;

-- Criar índices úteis para performance dos updates sequenciais (idempotente)
DO $$
DECLARE
    tbl text;
BEGIN
    -- Índices em owner_id
    FOR tbl IN SELECT unnest(ARRAY['wallets', 'clientes', 'carteira', 'pedidos', 'orcamentos', 'chamadas', 'groups', 'rascunhos']) LOOP
        EXECUTE format('
            DO $inner$ BEGIN
                IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = ''public'' AND table_name = %L AND column_name = ''owner_id'') THEN
                    CREATE INDEX IF NOT EXISTS idx_%I_owner_id ON public.%I(owner_id);
                END IF;
            END $inner$;', tbl, tbl, tbl);
    END LOOP;

    -- Índices em chaves estrangeiras colaborativas
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'group_members' AND column_name = 'group_id') THEN
        CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);
    END IF;
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'group_members' AND column_name = 'wallet_id') THEN
        CREATE INDEX IF NOT EXISTS idx_group_members_wallet_id ON public.group_members(wallet_id);
    END IF;
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'wallet_id') THEN
        CREATE INDEX IF NOT EXISTS idx_activity_logs_wallet_id ON public.activity_logs(wallet_id);
    END IF;
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'group_id') THEN
        CREATE INDEX IF NOT EXISTS idx_activity_logs_group_id ON public.activity_logs(group_id);
    END IF;
END
$$;

-- Funções auxiliares para RLS futura
CREATE OR REPLACE FUNCTION public.current_organization_id()
RETURNS uuid
LANGUAGE sql STABLE
AS $$
    -- Placeholder para fase 3 onde organization_id poderá vir do JWT claims
    SELECT null::uuid;
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(org_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organization_members
        WHERE organization_id = org_id
        AND user_id = auth.uid()
        AND status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin_or_owner(org_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.organization_members
        WHERE organization_id = org_id
        AND user_id = auth.uid()
        AND role IN ('owner', 'admin')
        AND status = 'active'
    );
$$;

-- VALIDAÇÃO BLOCO 2
SELECT 
    tabela, 
    coluna, 
    tipo 
FROM (
    SELECT 'organizations' as tabela, 'id' as coluna, 'uuid' as tipo 
    WHERE EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'id')
    UNION
    SELECT 'organization_members', 'organization_id', 'uuid'
    WHERE EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'organization_members' AND column_name = 'organization_id')
    UNION
    SELECT 'wallets', 'organization_id', 'uuid'
    WHERE EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'wallets' AND column_name = 'organization_id')
) as val_bloco_2;


-- ============================================================================
-- BLOCO 3 — Criação de organizations
-- Cria automaticamente as organizações baseadas nos owner_id legados.
-- ============================================================================

DO $$
DECLARE
    r record;
    sql_query text;
BEGIN
    -- Construir query dinâmica para buscar todos os owner_id distintos que são válidos
    sql_query := '
        SELECT owner_id FROM public.wallets WHERE owner_id IS NOT NULL
        UNION SELECT owner_id FROM public.clientes WHERE owner_id IS NOT NULL
        UNION SELECT owner_id FROM public.carteira WHERE owner_id IS NOT NULL
        UNION SELECT owner_id FROM public.pedidos WHERE owner_id IS NOT NULL
        UNION SELECT owner_id FROM public.orcamentos WHERE owner_id IS NOT NULL
        UNION SELECT owner_id FROM public.chamadas WHERE owner_id IS NOT NULL
    ';
    
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'groups') THEN
        sql_query := sql_query || ' UNION SELECT owner_id FROM public.groups WHERE owner_id IS NOT NULL';
    END IF;
    
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'rascunhos') THEN
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'rascunhos' AND column_name = 'owner_id') THEN
            sql_query := sql_query || ' UNION SELECT owner_id FROM public.rascunhos WHERE owner_id IS NOT NULL';
        ELSIF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'rascunhos' AND column_name = 'user_id') THEN
            sql_query := sql_query || ' UNION SELECT user_id FROM public.rascunhos WHERE user_id IS NOT NULL';
        END IF;
    END IF;

    -- Busca e cria a organization se não existir
    FOR r IN EXECUTE 'SELECT DISTINCT owner_id FROM (' || sql_query || ') AS dist_owners'
    LOOP
        INSERT INTO public.organizations (name, owner_id) 
        VALUES ('Empresa de ' || r.owner_id, r.owner_id) 
        ON CONFLICT (owner_id) DO NOTHING;
    END LOOP;
END;
$$;

-- VALIDAÇÃO BLOCO 3
SELECT count(*) as total_organizations FROM public.organizations;


-- ============================================================================
-- BLOCO 4 — Criação de organization_members
-- Associa o criador da organização como membro 'owner'.
-- ============================================================================

DO $$
DECLARE
    org record;
BEGIN
    FOR org IN SELECT id, owner_id FROM public.organizations WHERE owner_id IS NOT NULL
    LOOP
        INSERT INTO public.organization_members (organization_id, user_id, role)
        VALUES (org.id, org.owner_id, 'owner')
        ON CONFLICT (organization_id, user_id) DO NOTHING;
    END LOOP;
END;
$$;

-- VALIDAÇÃO BLOCO 4
SELECT count(*) as total_organization_members FROM public.organization_members;


-- ============================================================================
-- BLOCO 5 — Preenchimento de organization_id
-- Associa os registros legados às suas novas organizations sem sobrescrever.
-- ============================================================================

-- A. Atualiza tabelas principais com base no owner_id do registro vs owner_id da organization
DO $$
DECLARE
    org record;
BEGIN
    FOR org IN SELECT id as org_id, owner_id FROM public.organizations WHERE owner_id IS NOT NULL
    LOOP
        -- Atualizar tabelas principais
        UPDATE public.wallets SET organization_id = org.org_id WHERE owner_id = org.owner_id AND organization_id IS NULL;
        UPDATE public.clientes SET organization_id = org.org_id WHERE owner_id = org.owner_id AND organization_id IS NULL;
        UPDATE public.carteira SET organization_id = org.org_id WHERE owner_id = org.owner_id AND organization_id IS NULL;
        UPDATE public.pedidos SET organization_id = org.org_id WHERE owner_id = org.owner_id AND organization_id IS NULL;
        UPDATE public.orcamentos SET organization_id = org.org_id WHERE owner_id = org.owner_id AND organization_id IS NULL;
        UPDATE public.chamadas SET organization_id = org.org_id WHERE owner_id = org.owner_id AND organization_id IS NULL;
        
        -- Atualizar tabelas secundárias vinculadas estritamente ao owner
        IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'groups') THEN
            EXECUTE 'UPDATE public.groups SET organization_id = $1 WHERE owner_id = $2 AND organization_id IS NULL' USING org.org_id, org.owner_id;
        END IF;
        
        IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'rascunhos') THEN
            EXECUTE format('
                DO $inner$ 
                BEGIN 
                    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = ''public'' AND table_name = ''rascunhos'' AND column_name = ''owner_id'') THEN
                        UPDATE public.rascunhos SET organization_id = %L WHERE owner_id = %L AND organization_id IS NULL;
                    ELSIF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = ''public'' AND table_name = ''rascunhos'' AND column_name = ''user_id'') THEN
                        UPDATE public.rascunhos SET organization_id = %L WHERE user_id = %L AND organization_id IS NULL;
                    END IF;
                END $inner$;', org.org_id, org.owner_id, org.org_id, org.owner_id);
        END IF;
    END LOOP;
END;
$$;

-- B. Atualizar tabelas COLABORATIVAS que dependem das tabelas principais ou colunas fallback
DO $$
BEGIN
    -- 1. GROUP MEMBERS
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'group_members') THEN
        -- Derivar de groups.organization_id
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'group_members' AND column_name = 'group_id') THEN
            UPDATE public.group_members gm
            SET organization_id = g.organization_id
            FROM public.groups g
            WHERE gm.group_id = g.id AND gm.organization_id IS NULL AND g.organization_id IS NOT NULL;
        END IF;

        -- Derivar de wallets.organization_id (fallback seguro)
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'group_members' AND column_name = 'wallet_id') THEN
            UPDATE public.group_members gm
            SET organization_id = w.organization_id
            FROM public.wallets w
            WHERE gm.wallet_id = w.id AND gm.organization_id IS NULL AND w.organization_id IS NOT NULL;
        END IF;

        -- Fallback user_id (último recurso)
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'group_members' AND column_name = 'user_id') THEN
            UPDATE public.group_members gm
            SET organization_id = (SELECT id FROM public.organizations WHERE owner_id = gm.user_id LIMIT 1)
            WHERE gm.organization_id IS NULL;
        END IF;
    END IF;

    -- 2. ACTIVITY LOGS
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'activity_logs') THEN
        -- Derivar de wallets.organization_id
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'wallet_id') THEN
            UPDATE public.activity_logs al
            SET organization_id = w.organization_id
            FROM public.wallets w
            WHERE al.wallet_id = w.id AND al.organization_id IS NULL AND w.organization_id IS NOT NULL;
        END IF;

        -- Derivar de groups.organization_id
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'group_id') THEN
            UPDATE public.activity_logs al
            SET organization_id = g.organization_id
            FROM public.groups g
            WHERE al.group_id = g.id AND al.organization_id IS NULL AND g.organization_id IS NOT NULL;
        END IF;

        -- Derivar de organizations.owner_id caso a tabela de log possua owner_id explicitamente guardado
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'owner_id') THEN
             UPDATE public.activity_logs al
             SET organization_id = o.id
             FROM public.organizations o
             WHERE al.owner_id = o.owner_id AND al.organization_id IS NULL AND o.id IS NOT NULL;
        END IF;

        -- Fallback user_id (assumindo que user_id em activity log é o realizador, vinculando à org prioritária dele)
        IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'user_id') THEN
             UPDATE public.activity_logs al
             SET organization_id = (SELECT id FROM public.organizations WHERE owner_id = al.user_id LIMIT 1)
             WHERE al.organization_id IS NULL;
        END IF;
    END IF;
END;
$$;

-- VALIDAÇÃO BLOCO 5 (Verifica pendentes que ficaram sem organization_id)
SELECT 'wallets' as tabela, count(*) as null_orgs FROM public.wallets WHERE organization_id IS NULL AND owner_id IS NOT NULL
UNION SELECT 'clientes', count(*) FROM public.clientes WHERE organization_id IS NULL AND owner_id IS NOT NULL
UNION SELECT 'pedidos', count(*) FROM public.pedidos WHERE organization_id IS NULL AND owner_id IS NOT NULL
UNION SELECT 'orcamentos', count(*) FROM public.orcamentos WHERE organization_id IS NULL AND owner_id IS NOT NULL;

-- ===================================================== sql/multiempresa_fase3_rls_preparacao.sql
-- ============================================================================
-- MIGRAÇÃO FASE 3: PREPARAÇÃO DE ISOLAMENTO RLS (ROW LEVEL SECURITY)
-- ============================================================================
-- AVISOS IMPORTANTES:
-- - Este script apenas CRIA as novas políticas baseadas em organization_id.
-- - As políticas atuais NÃO foram removidas para garantir estabilidade (fase segura).
-- - O bloqueio só será efetivo quando a função current_organization_id() for atualizada
--   para retornar um UUID real e não NULL, ou quando as políticas antigas forem descartadas.
-- ============================================================================

-- Função para listar as tabelas a serem processadas
DO $$
DECLARE
    tbl text;
BEGIN
    FOR tbl IN SELECT unnest(ARRAY[
        'clientes', 
        'carteira', 
        'pedidos', 
        'orcamentos', 
        'chamadas', 
        'activity_logs', 
        'wallets'
    ]) LOOP
        -- Criar política de SELECT
        EXECUTE format('
            CREATE POLICY "org_isolation_select_%I" ON public.%I 
            FOR SELECT 
            USING (
                organization_id = public.current_organization_id() 
                OR public.current_organization_id() IS NULL
            );
        ', tbl, tbl);

        -- Criar política de INSERT
        EXECUTE format('
            CREATE POLICY "org_isolation_insert_%I" ON public.%I 
            FOR INSERT 
            WITH CHECK (
                organization_id = public.current_organization_id() 
                OR public.current_organization_id() IS NULL
            );
        ', tbl, tbl);

        -- Criar política de UPDATE
        EXECUTE format('
            CREATE POLICY "org_isolation_update_%I" ON public.%I 
            FOR UPDATE 
            USING (
                organization_id = public.current_organization_id() 
                OR public.current_organization_id() IS NULL
            )
            WITH CHECK (
                organization_id = public.current_organization_id() 
                OR public.current_organization_id() IS NULL
            );
        ', tbl, tbl);

        -- Criar política de DELETE
        EXECUTE format('
            CREATE POLICY "org_isolation_delete_%I" ON public.%I 
            FOR DELETE 
            USING (
                organization_id = public.current_organization_id() 
                OR public.current_organization_id() IS NULL
            );
        ', tbl, tbl);

    END LOOP;
END
$$;


-- ===================================================== sql/multiempresa_fase4_rls_ativacao.sql
-- ============================================================================
-- MIGRAÇÃO FASE 4: ATIVAÇÃO DE ISOLAMENTO RLS (ROW LEVEL SECURITY)
-- ============================================================================
-- Remove políticas permissivas antigas e aplica o isolamento real por organization_id.

-- PRE-VALIDAÇÃO (Descomentar e executar antes de prosseguir com a ativação de RLS)
/*
SELECT 
    (SELECT count(*) FROM public.clientes WHERE organization_id IS NULL) as clientes_orphans,
    (SELECT count(*) FROM public.carteira WHERE organization_id IS NULL) as carteira_orphans,
    (SELECT count(*) FROM public.pedidos WHERE organization_id IS NULL) as pedidos_orphans,
    (SELECT count(*) FROM public.orcamentos WHERE organization_id IS NULL) as orcamentos_orphans,
    (SELECT count(*) FROM public.chamadas WHERE organization_id IS NULL) as chamadas_orphans,
    (SELECT count(*) FROM public.activity_logs WHERE organization_id IS NULL) as activity_logs_orphans,
    (SELECT count(*) FROM public.wallets WHERE organization_id IS NULL) as wallets_orphans;

-- Se algum destes for maior que 0, não executar a migração abaixo ainda! 
-- É necessário que todos os registros tenham organization_id preenchido.
*/

DO $$
DECLARE
    tbl text;
    pol record;
BEGIN
    FOR tbl IN SELECT unnest(ARRAY[
        'clientes', 
        'carteira', 
        'pedidos', 
        'orcamentos', 
        'chamadas', 
        'activity_logs', 
        'wallets'
    ]) LOOP
        
        -- Habilitar RLS em todas as tabelas
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);

        -- Remover TODAS as policies existentes usando pg_policies
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = tbl
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
        END LOOP;

        -- CREATE RESTRICTIVE SELECT POLICY (Qualquer membro active)
        EXECUTE format('
            CREATE POLICY %I ON public.%I 
            FOR SELECT 
            USING (
                organization_id IN (
                    SELECT om.organization_id
                    FROM public.organization_members om
                    WHERE om.user_id = auth.uid()
                      AND om.status = ''active''
                )
            );
        ', 'org_isolation_select_' || tbl, tbl);

        -- CONFIGURAÇÃO ESPECÍFICA DE PERMISSÕES POR TABELA
        IF tbl = 'activity_logs' THEN
            -- activity_logs: Qualquer membro active pode inserir
            EXECUTE format('
                CREATE POLICY %I ON public.%I 
                FOR INSERT 
                WITH CHECK (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                    )
                );
            ', 'org_isolation_insert_' || tbl, tbl);

            -- activity_logs: Apenas owner ou admin podem atualizar/deletar
            EXECUTE format('
                CREATE POLICY %I ON public.%I 
                FOR UPDATE 
                USING (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                          AND om.role IN (''owner'', ''admin'')
                    )
                )
                WITH CHECK (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                          AND om.role IN (''owner'', ''admin'')
                    )
                );
            ', 'org_isolation_update_' || tbl, tbl);

            EXECUTE format('
                CREATE POLICY %I ON public.%I 
                FOR DELETE 
                USING (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                          AND om.role IN (''owner'', ''admin'')
                    )
                );
            ', 'org_isolation_delete_' || tbl, tbl);

        ELSE
            -- Outras tabelas: INSERT/UPDATE para owner, admin, seller
            EXECUTE format('
                CREATE POLICY %I ON public.%I 
                FOR INSERT 
                WITH CHECK (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                          AND om.role IN (''owner'', ''admin'', ''seller'')
                    )
                );
            ', 'org_isolation_insert_' || tbl, tbl);

            EXECUTE format('
                CREATE POLICY %I ON public.%I 
                FOR UPDATE 
                USING (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                          AND om.role IN (''owner'', ''admin'', ''seller'')
                    )
                )
                WITH CHECK (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                          AND om.role IN (''owner'', ''admin'', ''seller'')
                    )
                );
            ', 'org_isolation_update_' || tbl, tbl);

            -- Outras tabelas: DELETE SOMENTE owner e admin
            EXECUTE format('
                CREATE POLICY %I ON public.%I 
                FOR DELETE 
                USING (
                    organization_id IN (
                        SELECT om.organization_id
                        FROM public.organization_members om
                        WHERE om.user_id = auth.uid()
                          AND om.status = ''active''
                          AND om.role IN (''owner'', ''admin'')
                    )
                );
            ', 'org_isolation_delete_' || tbl, tbl);
        END IF;

    END LOOP;
END
$$;

-- Adicionando policies de leitura para organizations e organization_members
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'organizations' LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.organizations', pol.policyname);
    END LOOP;
END
$$;

CREATE POLICY "org_read_member" ON public.organizations
    FOR SELECT USING (
        id IN (
            SELECT organization_id 
            FROM public.organization_members 
            WHERE user_id = auth.uid()
              AND status = 'active'
        )
    );

ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'organization_members' LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.organization_members', pol.policyname);
    END LOOP;
END
$$;

CREATE POLICY "org_members_read_own" ON public.organization_members
    FOR SELECT USING (
        user_id = auth.uid()
    );



-- ===================================================== sql/multiempresa_fase5_groups_rls.sql
-- ============================================================================
-- FIX: CORREÇÃO DE RLS PARA A TABELA GROUPS
-- ============================================================================
-- Este script adiciona políticas de INSERT explícitas para a tabela groups,
-- corrigindo o erro "new row violates row-level security policy for table groups".

-- 1. Garante que owners possam inserir grupos
DROP POLICY IF EXISTS "Owner insert group" ON public.groups;
CREATE POLICY "Owner insert group" ON public.groups FOR INSERT WITH CHECK (auth.uid() = owner_id);

-- 2. Garante que owners possam selecionar e gerenciar (caso as políticas anteriores tenham sido perdidas)
DROP POLICY IF EXISTS "Owner update group" ON public.groups;
CREATE POLICY "Owner update group" ON public.groups FOR UPDATE USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owner delete group" ON public.groups;
CREATE POLICY "Owner delete group" ON public.groups FOR DELETE USING (auth.uid() = owner_id);

-- 3. Assegura que o RLS está ativo
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

-- 4. Opcional: Adicionar política ALL de fallback para donos e admins
DROP POLICY IF EXISTS "Admins can manage their groups" ON public.groups;
CREATE POLICY "Admins can manage their groups" ON public.groups
    FOR ALL USING (
        auth.uid() = owner_id OR 
        auth.uid() = admin_id OR
        EXISTS (
            SELECT 1 FROM public.group_members 
            WHERE group_id = public.groups.id 
            AND user_id = auth.uid() 
            AND role = 'admin'
        )
    );


-- ===================================================== sql/multiempresa_fase6_org_details.sql
-- ============================================================================
-- FASE 6: DETALHES DA ORGANIZAÇÃO (SAAS MULTIEMPRESA)
-- ============================================================================
-- Adiciona campos comerciais à tabela de organizações para suportar fluxo SaaS.

-- 1. Atualizar tabela de organizações
ALTER TABLE public.organizations 
ADD COLUMN IF NOT EXISTS cnpj text,
ADD COLUMN IF NOT EXISTS telefone text,
ADD COLUMN IF NOT EXISTS plan text DEFAULT 'free',
ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 2. Criar trigger para auto-atualizar updated_at se não existir
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'tr_organizations_updated_at') THEN
        CREATE TRIGGER tr_organizations_updated_at
        BEFORE UPDATE ON public.organizations
        FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
    END IF;
END $$;

-- 3. Comentários para documentação
COMMENT ON COLUMN public.organizations.cnpj IS 'CNPJ da empresa cliente';
COMMENT ON COLUMN public.organizations.telefone IS 'Telefone comercial da empresa';
COMMENT ON COLUMN public.organizations.plan IS 'Plano SaaS: free, pro, enterprise';


-- ===================================================== sql/multiempresa_fase7_account_type.sql
-- ============================================================================
-- FASE 7: TIPO DE CONTA (INDIVIDUAL VS EMPRESA)
-- ============================================================================

-- 1. Adicionar account_type na tabela organizations
ALTER TABLE public.organizations 
ADD COLUMN IF NOT EXISTS account_type text DEFAULT 'company'
CHECK (account_type IN ('individual', 'company'));

-- 2. Atualizar organizações antigas (se necessário, default já cuidará dos nulos nas novas)
UPDATE public.organizations 
SET account_type = 'company' 
WHERE account_type IS NULL;

-- Comentários para documentação
COMMENT ON COLUMN public.organizations.account_type IS 'Define se a conta é individual ou empresarial (company)';


-- ===================================================== sql/multiempresa_fase8_rls_final.sql
-- ========================================================================================
-- ARQUIVO: sql/multiempresa_fase8_rls_final.sql
-- OBJETIVO: Implementar RLS final e seguro para o fluxo multi-tenant (SaaS CRM/ERP)
-- ========================================================================================
-- AVISOS DE SEGURANÇA E BACKUP:
-- 1. Faça um backup do seu banco de dados antes de rodar este script.
-- 2. Este script deve ser rodado de uma só vez no Supabase SQL Editor.
-- 3. Nenhuma política usa "OR current_organization_id() IS NULL", isolamento total garantido.
-- 4. Esta fase pressupõe que o schema base já existe:
--    wallets, groups, group_members, clientes, carteira, pedidos, orcamentos, chamadas, activity_logs, profiles, notifications e rascunhos.
--    Se alguma tabela não existir, rode primeiro o schema base/migrações anteriores.
-- ========================================================================================

-- 1. Criação de tabelas base (se não existirem)
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  owner_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'seller',
  status text NOT NULL DEFAULT 'active',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Adicionar colunas essenciais com IF NOT EXISTS
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS account_type text;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS cnpj text;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS telefone text;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS plan text;

ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS role text;
ALTER TABLE public.organization_members ADD COLUMN IF NOT EXISTS status text;

ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS created_by_name text;

ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS admin_id uuid;
ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS access_code text;

ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS group_id uuid;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS wallet_id uuid;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS role text;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS status text;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS can_edit boolean;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS can_delete boolean;
ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS removed_at timestamp with time zone;

ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS wallet_id uuid;
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS group_id uuid;
ALTER TABLE public.activity_logs ADD COLUMN IF NOT EXISTS user_id uuid;

ALTER TABLE public.rascunhos ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.rascunhos ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.rascunhos ADD COLUMN IF NOT EXISTS wallet_id uuid;
ALTER TABLE public.rascunhos ADD COLUMN IF NOT EXISTS group_id uuid;

-- 1.5. PRÉ-CHECK BLOQUEANTE
-- Verificar duplicados antes de avançar na migração
-- Impede a execução se houver dados inconsistentes para evitar dropar policies em vão
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.organization_members
    GROUP BY organization_id, user_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicados encontrados em organization_members(organization_id, user_id). Corrija antes de criar índice único.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.group_members
    GROUP BY group_id, user_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicados encontrados em group_members(group_id, user_id). Corrija antes de criar índice único.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.groups
    WHERE access_code IS NOT NULL
    GROUP BY upper(trim(access_code))
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicados encontrados em groups(access_code). Corrija antes de criar índice único.';
  END IF;
END $$;

-- 2. Limpar policies anteriores APENAS das tabelas do CRM
DO $$ 
DECLARE 
  r RECORD;
BEGIN 
  FOR r IN (
    SELECT tablename, policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename IN (
        'organizations',
        'organization_members',
        'groups',
        'group_members',
        'wallets',
        'clientes',
        'carteira',
        'pedidos',
        'orcamentos',
        'chamadas',
        'activity_logs',
        'profiles',
        'notifications',
        'rascunhos'
      )
  ) 
  LOOP 
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename); 
  END LOOP; 
END $$;

-- 3. FUNÇÕES AUXILIARES DE SEGURANÇA (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.is_org_member(org_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_members.organization_id = org_id
      AND organization_members.user_id = auth.uid()
      AND organization_members.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin_or_owner(org_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_members.organization_id = org_id
      AND organization_members.user_id = auth.uid()
      AND organization_members.role IN ('owner', 'admin')
      AND organization_members.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_wallet(w_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.wallets w
    WHERE w.id = w_id
      AND (
        public.is_org_admin_or_owner(w.organization_id)
        OR EXISTS (
          SELECT 1
          FROM public.group_members gm
          WHERE gm.user_id = auth.uid()
            AND gm.status = 'active'
            AND gm.wallet_id = w.id
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_group(g_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = g_id
    AND (
      public.is_org_admin_or_owner(g.organization_id)
      OR (
        (g.owner_id = auth.uid() OR g.admin_id = auth.uid())
        AND public.is_org_member(g.organization_id)
      )
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.wallet_belongs_to_org(w_id uuid, org_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.wallets w
    WHERE w.id = w_id
      AND w.organization_id = org_id
  );
$$;

CREATE OR REPLACE FUNCTION public.group_belongs_to_org(g_id uuid, org_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.groups g
    WHERE g.id = g_id
      AND g.organization_id = org_id
  );
$$;

-- NOVO: RPC de Entrada via código seguro
CREATE OR REPLACE FUNCTION public.join_group_by_access_code(p_access_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group_id uuid;
  v_org_id uuid;
  v_owner_id uuid;
  v_user_id uuid;
  v_wallet_id uuid;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado.';
  END IF;

  p_access_code := upper(trim(p_access_code));
  IF p_access_code IS NULL OR p_access_code = '' THEN
    RAISE EXCEPTION 'Código inválido.';
  END IF;

  -- Buscar grupo
  SELECT id, organization_id, owner_id
  INTO v_group_id, v_org_id, v_owner_id
  FROM public.groups
  WHERE upper(trim(access_code)) = p_access_code
  LIMIT 1;

  IF v_group_id IS NULL THEN
    RAISE EXCEPTION 'Código inválido ou grupo não encontrado.';
  END IF;

  -- 1. Inserir ou reativar em group_members
  IF EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = v_group_id AND user_id = v_user_id
  ) THEN
    UPDATE public.group_members
    SET status = 'active', removed_at = NULL, role = 'member', organization_id = v_org_id
    WHERE group_id = v_group_id AND user_id = v_user_id
    RETURNING wallet_id INTO v_wallet_id;
  ELSE
    INSERT INTO public.group_members (organization_id, group_id, user_id, role, status, owner_id)
    VALUES (v_org_id, v_group_id, v_user_id, 'member', 'active', v_owner_id)
    RETURNING wallet_id INTO v_wallet_id;
  END IF;

  -- 2. Inserir ou reativar em organization_members
  IF EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = v_org_id AND user_id = v_user_id
  ) THEN
    UPDATE public.organization_members
    SET status = 'active', role = 'seller'
    WHERE organization_id = v_org_id AND user_id = v_user_id;
  ELSE
    INSERT INTO public.organization_members (organization_id, user_id, role, status)
    VALUES (v_org_id, v_user_id, 'seller', 'active');
  END IF;

  RETURN jsonb_build_object(
    'organization_id', v_org_id,
    'group_id', v_group_id,
    'wallet_id', v_wallet_id,
    'role', 'seller'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.join_group_by_access_code(text) TO authenticated;


-- Ativar RLS em todas as tabelas
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carteira ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orcamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chamadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rascunhos ENABLE ROW LEVEL SECURITY;

-- 3.5. Adicionar CONSTRAINTS / ÍNDICES

CREATE UNIQUE INDEX IF NOT EXISTS uniq_organization_members_org_user
ON public.organization_members(organization_id, user_id);

CREATE UNIQUE INDEX IF NOT EXISTS uniq_group_members_group_user
ON public.group_members(group_id, user_id);

CREATE UNIQUE INDEX IF NOT EXISTS uniq_groups_access_code_upper
ON public.groups (upper(trim(access_code)))
WHERE access_code IS NOT NULL;

-- 4. Criando POLICIES

-- Organizacoes
CREATE POLICY "Organizations: Leituras permitidas para membros ativos" ON public.organizations
  FOR SELECT TO authenticated
  USING (public.is_org_member(id) OR owner_id = auth.uid());

CREATE POLICY "Organizations: Insert apenas para próprio dono" ON public.organizations
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Organizations: Update apenas por dono ou admin" ON public.organizations
  FOR UPDATE TO authenticated
  USING (public.is_org_admin_or_owner(id))
  WITH CHECK (public.is_org_admin_or_owner(id));

CREATE POLICY "Organizations: Delete permitido ao dono (Rollback)" ON public.organizations
  FOR DELETE TO authenticated
  USING (owner_id = auth.uid());


-- Organization Members
CREATE POLICY "OrgMembers: Leitura de dados" ON public.organization_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() 
    OR public.is_org_admin_or_owner(organization_id)
  );

CREATE POLICY "OrgMembers: Insert durante onboarding e convites" ON public.organization_members
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      user_id = auth.uid()
      AND role = 'owner'
      AND EXISTS (
        SELECT 1
        FROM public.organizations o
        WHERE o.id = organization_id
          AND o.owner_id = auth.uid()
      )
    )
    OR public.is_org_admin_or_owner(organization_id)
  );

CREATE POLICY "OrgMembers: Update por admin" ON public.organization_members
  FOR UPDATE TO authenticated
  USING (public.is_org_admin_or_owner(organization_id))
  WITH CHECK (public.is_org_admin_or_owner(organization_id));

CREATE POLICY "OrgMembers: Delete apenas admin" ON public.organization_members
  FOR DELETE TO authenticated
  USING (
    public.is_org_admin_or_owner(organization_id)
  );

-- Groups
CREATE POLICY "Groups: Leitura admin ou participante" ON public.groups
  FOR SELECT TO authenticated
  USING (
    public.is_org_admin_or_owner(organization_id)
    OR EXISTS (
      SELECT 1
      FROM public.group_members gm
      WHERE gm.group_id = groups.id
        AND gm.user_id = auth.uid()
        AND gm.status = 'active'
    )
    OR (
      (owner_id = auth.uid() OR admin_id = auth.uid())
      AND public.is_org_member(organization_id)
    )
  );

CREATE POLICY "Groups: Insert por owner ou admin" ON public.groups
  FOR INSERT TO authenticated
  WITH CHECK (public.is_org_admin_or_owner(organization_id));

CREATE POLICY "Groups: Update por owner ou admin" ON public.groups
  FOR UPDATE TO authenticated
  USING (public.is_org_admin_or_owner(organization_id))
  WITH CHECK (public.is_org_admin_or_owner(organization_id));

CREATE POLICY "Groups: Delete por admin ou owner" ON public.groups
  FOR DELETE TO authenticated
  USING (public.is_org_admin_or_owner(organization_id));

-- Group Members
CREATE POLICY "GroupMembers: Leitura" ON public.group_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() 
    OR public.can_manage_group(group_id)
    OR public.is_org_admin_or_owner(organization_id)
  );

CREATE POLICY "GroupMembers: Insert" ON public.group_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.group_belongs_to_org(group_id, organization_id)
    AND (
      public.can_manage_group(group_id)
      OR public.is_org_admin_or_owner(organization_id)
    )
  );

CREATE POLICY "GroupMembers: Update" ON public.group_members
  FOR UPDATE TO authenticated
  USING (
    public.group_belongs_to_org(group_id, organization_id)
    AND (
      public.can_manage_group(group_id)
      OR public.is_org_admin_or_owner(organization_id)
    )
  )
  WITH CHECK (
    public.group_belongs_to_org(group_id, organization_id)
    AND (
      public.can_manage_group(group_id)
      OR public.is_org_admin_or_owner(organization_id)
    )
  );

CREATE POLICY "GroupMembers: Delete" ON public.group_members
  FOR DELETE TO authenticated
  USING (
    public.can_manage_group(group_id)
    OR public.is_org_admin_or_owner(organization_id)
  );

-- Wallets
CREATE POLICY "Wallets: Leitura" ON public.wallets
  FOR SELECT TO authenticated
  USING (public.can_access_wallet(id));

CREATE POLICY "Wallets: Insert" ON public.wallets
  FOR INSERT TO authenticated
  WITH CHECK (public.is_org_admin_or_owner(organization_id));

CREATE POLICY "Wallets: Update" ON public.wallets
  FOR UPDATE TO authenticated
  USING (public.is_org_admin_or_owner(organization_id))
  WITH CHECK (public.is_org_admin_or_owner(organization_id));

CREATE POLICY "Wallets: Delete" ON public.wallets
  FOR DELETE TO authenticated
  USING (public.is_org_admin_or_owner(organization_id));

-- Dados basicos CRM
-- Clientes
CREATE POLICY "Clientes: Select" ON public.clientes FOR SELECT TO authenticated USING (
  public.is_org_admin_or_owner(organization_id)
  OR EXISTS (
    SELECT 1
    FROM public.carteira c
    WHERE c.organization_id = clientes.organization_id
      AND c.cod = clientes.cod
      AND public.wallet_belongs_to_org(c.wallet_id, clientes.organization_id)
      AND public.can_access_wallet(c.wallet_id)
  )
);
CREATE POLICY "Clientes: Insert" ON public.clientes FOR INSERT TO authenticated WITH CHECK (public.is_org_member(organization_id));
CREATE POLICY "Clientes: Update" ON public.clientes FOR UPDATE TO authenticated USING (
  public.is_org_admin_or_owner(organization_id)
  OR EXISTS (
    SELECT 1
    FROM public.carteira c
    WHERE c.organization_id = clientes.organization_id
      AND c.cod = clientes.cod
      AND public.wallet_belongs_to_org(c.wallet_id, clientes.organization_id)
      AND public.can_access_wallet(c.wallet_id)
  )
);
CREATE POLICY "Clientes: Delete" ON public.clientes FOR DELETE TO authenticated USING (public.is_org_admin_or_owner(organization_id));

-- Carteira
CREATE POLICY "CateiraVinc: Select" ON public.carteira FOR SELECT TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "CateiraVinc: Insert" ON public.carteira FOR INSERT TO authenticated WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "CateiraVinc: Update" ON public.carteira FOR UPDATE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
) WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "CateiraVinc: Delete" ON public.carteira FOR DELETE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND (
    public.is_org_admin_or_owner(organization_id) OR (
      EXISTS (
        SELECT 1 FROM public.group_members gm
        WHERE gm.user_id = auth.uid() AND gm.status = 'active'
        AND gm.wallet_id = carteira.wallet_id AND gm.can_delete = true
      )
    )
  )
);

-- Pedidos
CREATE POLICY "Pedidos: Select" ON public.pedidos FOR SELECT TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Pedidos: Insert" ON public.pedidos FOR INSERT TO authenticated WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Pedidos: Update" ON public.pedidos FOR UPDATE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
) WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Pedidos: Delete" ON public.pedidos FOR DELETE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.is_org_admin_or_owner(organization_id)
);

-- Orçamentos
CREATE POLICY "Orcamentos: Select" ON public.orcamentos FOR SELECT TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Orcamentos: Insert" ON public.orcamentos FOR INSERT TO authenticated WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Orcamentos: Update" ON public.orcamentos FOR UPDATE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
) WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Orcamentos: Delete" ON public.orcamentos FOR DELETE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.is_org_admin_or_owner(organization_id)
);

-- Chamadas
CREATE POLICY "Chamadas: Select" ON public.chamadas FOR SELECT TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Chamadas: Insert" ON public.chamadas FOR INSERT TO authenticated WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Chamadas: Update" ON public.chamadas FOR UPDATE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
) WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);
CREATE POLICY "Chamadas: Delete" ON public.chamadas FOR DELETE TO authenticated USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.is_org_admin_or_owner(organization_id)
);

-- Rascunhos
CREATE POLICY "Rascunhos: Select" ON public.rascunhos FOR SELECT TO authenticated USING (
  owner_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND wallet_id IS NOT NULL
    AND public.is_org_member(organization_id)
    AND public.wallet_belongs_to_org(wallet_id, organization_id)
    AND public.can_access_wallet(wallet_id)
  )
);
CREATE POLICY "Rascunhos: Insert" ON public.rascunhos FOR INSERT TO authenticated WITH CHECK (
  owner_id = auth.uid()
  AND (
    organization_id IS NULL
    OR public.is_org_member(organization_id)
  )
  AND (
    wallet_id IS NULL
    OR (
      organization_id IS NOT NULL
      AND public.wallet_belongs_to_org(wallet_id, organization_id)
      AND public.can_access_wallet(wallet_id)
    )
  )
);
CREATE POLICY "Rascunhos: Update" ON public.rascunhos FOR UPDATE TO authenticated USING (
  owner_id = auth.uid()
) WITH CHECK (
  owner_id = auth.uid()
  AND (
    organization_id IS NULL
    OR public.is_org_member(organization_id)
  )
  AND (
    wallet_id IS NULL
    OR (
      organization_id IS NOT NULL
      AND public.wallet_belongs_to_org(wallet_id, organization_id)
      AND public.can_access_wallet(wallet_id)
    )
  )
);
CREATE POLICY "Rascunhos: Delete" ON public.rascunhos FOR DELETE TO authenticated USING (
  owner_id = auth.uid()
);

-- Activity Logs E Notifications
CREATE POLICY "ActivityLogs: Select" ON public.activity_logs
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_org_admin_or_owner(organization_id)
    OR (
      group_id IS NOT NULL
      AND public.group_belongs_to_org(group_id, organization_id)
      AND public.can_manage_group(group_id)
    )
    OR EXISTS (
      SELECT 1
      FROM public.group_members gm
      WHERE gm.user_id = auth.uid()
        AND gm.status = 'active'
        AND (
          (
            activity_logs.group_id IS NOT NULL
            AND gm.group_id = activity_logs.group_id
            AND public.group_belongs_to_org(activity_logs.group_id, activity_logs.organization_id)
          )
          OR (
            activity_logs.wallet_id IS NOT NULL
            AND gm.wallet_id = activity_logs.wallet_id
            AND public.wallet_belongs_to_org(activity_logs.wallet_id, activity_logs.organization_id)
          )
        )
    )
  );

CREATE POLICY "ActivityLogs: Insert" ON public.activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_org_member(organization_id)
    AND (
      wallet_id IS NULL
      OR public.wallet_belongs_to_org(wallet_id, organization_id)
    )
    AND (
      group_id IS NULL
      OR public.group_belongs_to_org(group_id, organization_id)
    )
  );

CREATE POLICY "Notifications: Tudo por usuario logado" ON public.notifications
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Profiles
CREATE POLICY "Profiles: Todos podem ler (Public)" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Profiles: Insert próprio" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Profiles: Update próprio" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());



-- ===================================================== sql/perfil_fase9_fix.sql
-- Fase 9 Fix: Constraint e RLS para tabela perfil
ALTER TABLE public.perfil ADD COLUMN IF NOT EXISTS owner_id uuid;
ALTER TABLE public.perfil ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE public.perfil ADD COLUMN IF NOT EXISTS meta numeric DEFAULT 0;
ALTER TABLE public.perfil ADD COLUMN IF NOT EXISTS comissao numeric DEFAULT 0;
ALTER TABLE public.perfil ADD COLUMN IF NOT EXISTS imposto numeric DEFAULT 0;

-- Pré-check de duplicados antes de criar a constraint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.perfil
    WHERE owner_id IS NOT NULL
      AND organization_id IS NOT NULL
    GROUP BY owner_id, organization_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Existem perfis duplicados em public.perfil. Resolva manualmente antes de criar a constraint owner_id + organization_id.';
  END IF;
END $$;

-- Evita duplicidade de perfil por organizacao p/ compatibilidade com upsert
DROP INDEX IF EXISTS uniq_perfil_owner_org;
ALTER TABLE public.perfil DROP CONSTRAINT IF EXISTS perfil_owner_id_organization_id_key;

ALTER TABLE public.perfil ADD CONSTRAINT perfil_owner_id_organization_id_key UNIQUE (owner_id, organization_id);

-- Habilita RLS
ALTER TABLE public.perfil ENABLE ROW LEVEL SECURITY;

-- Limpar policies antigas se necessário
DROP POLICY IF EXISTS "Perfil: Select próprio" ON public.perfil;
DROP POLICY IF EXISTS "Perfil: Insert próprio" ON public.perfil;
DROP POLICY IF EXISTS "Perfil: Update próprio" ON public.perfil;
DROP POLICY IF EXISTS "Perfil: Delete próprio" ON public.perfil;

-- Novas Policies
CREATE POLICY "Perfil: Select próprio" ON public.perfil
FOR SELECT TO authenticated
USING (owner_id = auth.uid());

CREATE POLICY "Perfil: Insert próprio" ON public.perfil
FOR INSERT TO authenticated
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Perfil: Update próprio" ON public.perfil
FOR UPDATE TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Perfil: Delete próprio" ON public.perfil
FOR DELETE TO authenticated
USING (owner_id = auth.uid());


-- ===================================================== supabase/migrations/20260504000000_add_orcamento_id.sql
ALTER TABLE public.pedidos
ADD COLUMN IF NOT EXISTS orcamento_id uuid;

CREATE INDEX IF NOT EXISTS idx_pedidos_orcamento_id
ON public.pedidos(orcamento_id);

NOTIFY pgrst, 'reload schema';


-- ===================================================== supabase/migrations/20261125000000_catalogo_itens_orcamento_detalhado.sql
-- Catálogo de itens por carteira e snapshots de linhas para orçamentos e pedidos.
-- Os registros antigos continuam válidos com itens = [].

ALTER TABLE public.orcamentos
  ADD COLUMN IF NOT EXISTS itens JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS itens JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.catalogo_itens (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  codigo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  unidade TEXT NOT NULL DEFAULT 'PC',
  preco_venda NUMERIC(14, 4) NOT NULL DEFAULT 0,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT catalogo_itens_wallet_codigo_unique UNIQUE (wallet_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_catalogo_itens_wallet_active
  ON public.catalogo_itens (wallet_id, ativo, codigo);

ALTER TABLE public.catalogo_itens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Catalog items view wallet" ON public.catalogo_itens;
CREATE POLICY "Catalog items view wallet" ON public.catalogo_itens FOR SELECT
USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);

DROP POLICY IF EXISTS "Catalog items insert wallet" ON public.catalogo_itens;
CREATE POLICY "Catalog items insert wallet" ON public.catalogo_itens FOR INSERT
WITH CHECK (
  owner_id = auth.uid()
  AND public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);

DROP POLICY IF EXISTS "Catalog items update owner" ON public.catalogo_itens;
CREATE POLICY "Catalog items update owner" ON public.catalogo_itens FOR UPDATE
USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
)
WITH CHECK (
  owner_id = auth.uid()
  AND public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);

DROP POLICY IF EXISTS "Catalog items delete owner" ON public.catalogo_itens;
CREATE POLICY "Catalog items delete owner" ON public.catalogo_itens FOR DELETE
USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.is_org_admin_or_owner(organization_id)
);

NOTIFY pgrst, 'reload schema';


-- ===================================================== supabase/migrations/20261126000000_fiscal_company_profile_and_document_origin.sql
-- Dados da empresa e origem dos documentos, base para faturamento fiscal no CRM.
-- Pedidos e orçamentos antigos ficam como externos por segurança: somente novos
-- registros criados explicitamente no app poderão entrar no futuro fluxo de emissão.

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS razao_social TEXT,
  ADD COLUMN IF NOT EXISTS inscricao_estadual TEXT,
  ADD COLUMN IF NOT EXISTS regime_tributario TEXT,
  ADD COLUMN IF NOT EXISTS email_fiscal TEXT,
  ADD COLUMN IF NOT EXISTS cep TEXT,
  ADD COLUMN IF NOT EXISTS logradouro TEXT,
  ADD COLUMN IF NOT EXISTS numero TEXT,
  ADD COLUMN IF NOT EXISTS complemento TEXT,
  ADD COLUMN IF NOT EXISTS bairro TEXT,
  ADD COLUMN IF NOT EXISTS cidade TEXT,
  ADD COLUMN IF NOT EXISTS uf TEXT,
  ADD COLUMN IF NOT EXISTS codigo_municipio_ibge TEXT;

ALTER TABLE public.orcamentos
  ADD COLUMN IF NOT EXISTS origem TEXT NOT NULL DEFAULT 'externo',
  ADD COLUMN IF NOT EXISTS prazo_entrega DATE,
  ADD COLUMN IF NOT EXISTS validade_proposta_dias INTEGER,
  ADD COLUMN IF NOT EXISTS tipo_frete TEXT,
  ADD COLUMN IF NOT EXISTS detalhe_frete TEXT,
  ADD COLUMN IF NOT EXISTS condicao_pagamento TEXT;

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS origem TEXT NOT NULL DEFAULT 'externo',
  ADD COLUMN IF NOT EXISTS prazo_entrega DATE,
  ADD COLUMN IF NOT EXISTS validade_proposta_dias INTEGER,
  ADD COLUMN IF NOT EXISTS tipo_frete TEXT,
  ADD COLUMN IF NOT EXISTS detalhe_frete TEXT,
  ADD COLUMN IF NOT EXISTS condicao_pagamento TEXT;

COMMENT ON COLUMN public.organizations.razao_social IS 'Razão social do emitente fiscal';
COMMENT ON COLUMN public.organizations.inscricao_estadual IS 'Inscrição estadual do emitente fiscal';
COMMENT ON COLUMN public.organizations.regime_tributario IS 'Regime tributário do emitente fiscal';
COMMENT ON COLUMN public.organizations.codigo_municipio_ibge IS 'Código IBGE do município do emitente fiscal';
COMMENT ON COLUMN public.orcamentos.origem IS 'Origem do orçamento: app, pdf_importado ou externo';
COMMENT ON COLUMN public.pedidos.origem IS 'Origem do pedido: app, pdf_importado ou externo';
COMMENT ON COLUMN public.orcamentos.prazo_entrega IS 'Data de entrega combinada no orçamento';
COMMENT ON COLUMN public.orcamentos.tipo_frete IS 'Modalidade do frete, FOB ou CIF';
COMMENT ON COLUMN public.orcamentos.condicao_pagamento IS 'Condição de pagamento comercial';

NOTIFY pgrst, 'reload schema';


-- ===================================================== supabase/migrations/20261127000000_cadastros_auxiliares_uno.sql
-- Fase 1: cadastros auxiliares no padrão do UNO ERP.
-- Todos são da empresa (organization), valem para todas as carteiras e ganham
-- código sequencial gerado pelo banco. Orçamentos, pedidos e clientes passam a
-- apontar para eles; os campos de texto antigos continuam como cópia do que
-- foi usado em cada documento.
--
-- Cadastros: situações de venda, NOPs, formas e condições de pagamento,
-- transportadoras, fornecedores, tabelas de preço, vendedores, regiões e
-- grupos de cliente. Situações e formas de pagamento já nascem com o padrão
-- do UNO para cada empresa.

-- Código sequencial por empresa e updated_at -------------------------------
CREATE OR REPLACE FUNCTION public.set_cadastro_codigo()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.codigo IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext(TG_TABLE_NAME || ':' || NEW.organization_id::text));
    EXECUTE format('SELECT COALESCE(MAX(codigo), 0) + 1 FROM public.%I WHERE organization_id = $1', TG_TABLE_NAME)
      INTO NEW.codigo
      USING NEW.organization_id;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- Situações de venda (UNO CDW0022) ------------------------------------------
CREATE TABLE IF NOT EXISTS public.situacoes_venda (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  etapa TEXT NOT NULL DEFAULT 'outra' CHECK (etapa IN ('cotacao', 'pedido', 'aguardando_aprovacao', 'aprovado', 'separado', 'faturado', 'entregue', 'cancelado', 'outra')),
  ordem INTEGER NOT NULL DEFAULT 0,
  dias_aviso INTEGER,
  email_responsavel TEXT,
  texto_email_cliente TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT situacoes_venda_org_codigo_unique UNIQUE (organization_id, codigo)
);

-- NOPs, natureza da operação (UNO CDW0018) ----------------------------------
CREATE TABLE IF NOT EXISTS public.nops (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  tipo_nf TEXT NOT NULL DEFAULT 'saida' CHECK (tipo_nf IN ('saida', 'entrada', 'servico')),
  tipo_emitente TEXT NOT NULL DEFAULT 'cliente' CHECK (tipo_emitente IN ('cliente', 'fornecedor')),
  cfop TEXT,
  dentro_estado TEXT NOT NULL DEFAULT 'indiferente' CHECK (dentro_estado IN ('sim', 'nao', 'indiferente')),
  atualiza_estoque BOOLEAN NOT NULL DEFAULT TRUE,
  gera_contas_receber BOOLEAN NOT NULL DEFAULT TRUE,
  gera_contas_pagar BOOLEAN NOT NULL DEFAULT FALSE,
  estatistica_venda BOOLEAN NOT NULL DEFAULT TRUE,
  atualiza_custo_medio BOOLEAN NOT NULL DEFAULT FALSE,
  tipo_especial TEXT CHECK (tipo_especial IN ('bonificacao', 'devolucao', 'retorno', 'remessa', 'entrega_futura')),
  cst_pis_cofins TEXT,
  ipi_na_base_icms BOOLEAN NOT NULL DEFAULT FALSE,
  antecipa_st BOOLEAN NOT NULL DEFAULT FALSE,
  mensagem_nf TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT nops_org_codigo_unique UNIQUE (organization_id, codigo)
);

-- Formas de pagamento (UNO CDW0007) -----------------------------------------
CREATE TABLE IF NOT EXISTS public.formas_pagamento (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'boleto' CHECK (tipo IN ('dinheiro', 'boleto', 'pix', 'cartao_credito', 'cartao_debito', 'cheque', 'deposito', 'credito_devolucao', 'outro')),
  taxa_percentual NUMERIC(6, 3) NOT NULL DEFAULT 0,
  baixa_automatica BOOLEAN NOT NULL DEFAULT FALSE,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT formas_pagamento_org_codigo_unique UNIQUE (organization_id, codigo)
);

-- Condições de pagamento (UNO CDW0006) --------------------------------------
CREATE TABLE IF NOT EXISTS public.condicoes_pagamento (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  -- Dias de cada parcela. {0} = à vista, {28}, {30,60,90}.
  dias_parcelas INTEGER[] NOT NULL DEFAULT '{0}',
  -- % de cada parcela; vazio = parcelas iguais (diferença de centavos na última).
  percentuais_parcelas NUMERIC(7, 4)[],
  -- Multiplica o total: 0,97 = desconto à vista; 1,02 = acréscimo a prazo.
  indice_financiamento NUMERIC(8, 5) NOT NULL DEFAULT 1,
  tipo_vencimento TEXT NOT NULL DEFAULT 'dias_emissao' CHECK (tipo_vencimento IN ('dias_emissao', 'fora_semana', 'fora_dezena', 'fora_mes')),
  valor_minimo NUMERIC(14, 2) NOT NULL DEFAULT 0,
  controla_limite_credito BOOLEAN NOT NULL DEFAULT TRUE,
  recalcula_no_faturamento BOOLEAN NOT NULL DEFAULT TRUE,
  forma_pagamento_padrao_id UUID REFERENCES public.formas_pagamento(id) ON DELETE SET NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT condicoes_pagamento_org_codigo_unique UNIQUE (organization_id, codigo),
  CONSTRAINT condicoes_pagamento_percentuais_len CHECK (
    percentuais_parcelas IS NULL OR array_length(percentuais_parcelas, 1) = array_length(dias_parcelas, 1)
  )
);

-- Fornecedores (UNO CDW0003) ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fornecedores (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  cnpj TEXT NOT NULL,
  razao_social TEXT NOT NULL,
  nome_fantasia TEXT,
  inscricao_estadual TEXT,
  simples_nacional BOOLEAN NOT NULL DEFAULT FALSE,
  tipo_contribuinte TEXT NOT NULL DEFAULT 'contribuinte' CHECK (tipo_contribuinte IN ('contribuinte', 'isento', 'nao_contribuinte')),
  cep TEXT, logradouro TEXT, numero TEXT, complemento TEXT, bairro TEXT, cidade TEXT, uf TEXT,
  contato TEXT,
  telefone TEXT,
  email TEXT,
  comprador TEXT,
  tipo_frete TEXT CHECK (tipo_frete IN ('CIF', 'FOB', 'CIFD', 'RETIRA', 'SEM_FRETE', 'TERCEIROS')),
  transportadora_id UUID,
  condicao_pagamento_id UUID REFERENCES public.condicoes_pagamento(id) ON DELETE SET NULL,
  forma_pagamento_id UUID REFERENCES public.formas_pagamento(id) ON DELETE SET NULL,
  dados_bancarios TEXT,
  nota INTEGER CHECK (nota BETWEEN 0 AND 10),
  validade_cadastro DATE,
  observacoes TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fornecedores_org_codigo_unique UNIQUE (organization_id, codigo),
  CONSTRAINT fornecedores_org_cnpj_unique UNIQUE (organization_id, cnpj)
);

-- Transportadoras (UNO CDW0008) ---------------------------------------------
CREATE TABLE IF NOT EXISTS public.transportadoras (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  cnpj TEXT NOT NULL,
  razao_social TEXT NOT NULL,
  nome_fantasia TEXT,
  inscricao_estadual TEXT,
  cep TEXT, logradouro TEXT, numero TEXT, complemento TEXT, bairro TEXT, cidade TEXT, uf TEXT,
  telefone TEXT,
  email TEXT,
  fornecedor_id UUID REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  gera_romaneio BOOLEAN NOT NULL DEFAULT TRUE,
  calculo_frete TEXT NOT NULL DEFAULT 'manual' CHECK (calculo_frete IN ('manual', 'tabela')),
  observacoes TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT transportadoras_org_codigo_unique UNIQUE (organization_id, codigo),
  CONSTRAINT transportadoras_org_cnpj_unique UNIQUE (organization_id, cnpj)
);

DO $$ BEGIN
  ALTER TABLE public.fornecedores
    ADD CONSTRAINT fornecedores_transportadora_fk FOREIGN KEY (transportadora_id)
    REFERENCES public.transportadoras(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Tabelas de preço (UNO CDW0203). Os preços por item entram na fase 2. ------
CREATE TABLE IF NOT EXISTS public.tabelas_preco (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  vigencia_inicio DATE,
  vigencia_fim DATE,
  desconto_maximo_pct NUMERIC(6, 3) NOT NULL DEFAULT 0,
  acrescimo_maximo_pct NUMERIC(6, 3) NOT NULL DEFAULT 0,
  ufs_permitidas TEXT[],
  tipo_contribuinte TEXT CHECK (tipo_contribuinte IN ('contribuinte', 'isento', 'nao_contribuinte')),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tabelas_preco_org_codigo_unique UNIQUE (organization_id, codigo)
);

-- Vendedores (colaboradores do UNO, com comissão) ---------------------------
CREATE TABLE IF NOT EXISTS public.vendedores (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  nome TEXT NOT NULL,
  email TEXT,
  telefone TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  comissao_pct NUMERIC(6, 3) NOT NULL DEFAULT 0,
  meta_mensal NUMERIC(14, 2),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT vendedores_org_codigo_unique UNIQUE (organization_id, codigo)
);

-- Regiões e grupos de cliente ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.regioes (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  ufs TEXT[],
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT regioes_org_codigo_unique UNIQUE (organization_id, codigo)
);

CREATE TABLE IF NOT EXISTS public.grupos_cliente (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT grupos_cliente_org_codigo_unique UNIQUE (organization_id, codigo)
);

-- Triggers, RLS e índices em todos os cadastros -----------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['situacoes_venda', 'nops', 'formas_pagamento', 'condicoes_pagamento', 'fornecedores',
                           'transportadoras', 'tabelas_preco', 'vendedores', 'regioes', 'grupos_cliente'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', t || '_codigo', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_cadastro_codigo()', t || '_codigo', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || ' select org', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT USING (public.is_org_member(organization_id))', t || ' select org', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || ' insert org', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT WITH CHECK (owner_id = auth.uid() AND public.is_org_member(organization_id))', t || ' insert org', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || ' update org', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE USING (public.is_org_member(organization_id)) WITH CHECK (public.is_org_member(organization_id))', t || ' update org', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || ' delete admin', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE USING (public.is_org_admin_or_owner(organization_id))', t || ' delete admin', t);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (organization_id, ativo, codigo)', 'idx_' || t || '_org_ativo', t);
  END LOOP;
END $$;

-- Padrões do UNO para cada empresa existente ---------------------------------
INSERT INTO public.situacoes_venda (organization_id, codigo, descricao, etapa, ordem, dias_aviso)
SELECT o.id, s.codigo, s.descricao, s.etapa, s.ordem, s.dias_aviso
FROM public.organizations o
CROSS JOIN (VALUES
  (1, 'COTAÇÃO', 'cotacao', 10, 7),
  (2, 'PEDIDO', 'pedido', 20, 2),
  (3, 'AGUARDANDO APROVAÇÃO', 'aguardando_aprovacao', 30, 1),
  (4, 'APROVADO', 'aprovado', 40, 2),
  (5, 'SEPARADO', 'separado', 50, 1),
  (6, 'FATURADO', 'faturado', 60, 5),
  (7, 'ENTREGUE', 'entregue', 70, NULL),
  (8, 'CANCELADO', 'cancelado', 90, NULL)
) AS s(codigo, descricao, etapa, ordem, dias_aviso)
WHERE NOT EXISTS (SELECT 1 FROM public.situacoes_venda x WHERE x.organization_id = o.id);

INSERT INTO public.formas_pagamento (organization_id, codigo, descricao, tipo)
SELECT o.id, f.codigo, f.descricao, f.tipo
FROM public.organizations o
CROSS JOIN (VALUES
  (1, 'BOLETO', 'boleto'),
  (2, 'PIX', 'pix'),
  (3, 'DEPÓSITO / TRANSFERÊNCIA', 'deposito'),
  (4, 'DINHEIRO', 'dinheiro'),
  (5, 'CARTÃO DE CRÉDITO', 'cartao_credito'),
  (6, 'CARTÃO DE DÉBITO', 'cartao_debito'),
  (7, 'CHEQUE', 'cheque'),
  (8, 'CRÉDITO DE DEVOLUÇÃO', 'credito_devolucao')
) AS f(codigo, descricao, tipo)
WHERE NOT EXISTS (SELECT 1 FROM public.formas_pagamento x WHERE x.organization_id = o.id);

-- Vínculos nos documentos ----------------------------------------------------
ALTER TABLE public.orcamentos
  ADD COLUMN IF NOT EXISTS transportadora_id UUID REFERENCES public.transportadoras(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS condicao_pagamento_id UUID REFERENCES public.condicoes_pagamento(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS forma_pagamento_id UUID REFERENCES public.formas_pagamento(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS nop_id UUID REFERENCES public.nops(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS nop_descricao TEXT,
  ADD COLUMN IF NOT EXISTS tabela_preco_id UUID REFERENCES public.tabelas_preco(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS vendedor_id UUID REFERENCES public.vendedores(id) ON DELETE SET NULL;

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS transportadora_id UUID REFERENCES public.transportadoras(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS condicao_pagamento_id UUID REFERENCES public.condicoes_pagamento(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS forma_pagamento_id UUID REFERENCES public.formas_pagamento(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS nop_id UUID REFERENCES public.nops(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS nop_descricao TEXT,
  ADD COLUMN IF NOT EXISTS tabela_preco_id UUID REFERENCES public.tabelas_preco(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS vendedor_id UUID REFERENCES public.vendedores(id) ON DELETE SET NULL;

-- Cliente: dados comerciais e fiscais do UNO (CDW0101) -----------------------
ALTER TABLE public.clientes
  ADD COLUMN IF NOT EXISTS tipo_contribuinte TEXT CHECK (tipo_contribuinte IN ('contribuinte', 'isento', 'nao_contribuinte')),
  ADD COLUMN IF NOT EXISTS consumidor_final BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS limite_credito NUMERIC(14, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bloqueado_faturamento BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS motivo_bloqueio TEXT,
  ADD COLUMN IF NOT EXISTS email_cobranca TEXT,
  ADD COLUMN IF NOT EXISTS email_nfe TEXT,
  ADD COLUMN IF NOT EXISTS aceita_faturamento_parcial BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS tabela_preco_padrao_id UUID REFERENCES public.tabelas_preco(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS condicao_pagamento_padrao_id UUID REFERENCES public.condicoes_pagamento(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS forma_pagamento_padrao_id UUID REFERENCES public.formas_pagamento(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS nop_padrao_id UUID REFERENCES public.nops(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS transportadora_padrao_id UUID REFERENCES public.transportadoras(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS tipo_frete_padrao TEXT CHECK (tipo_frete_padrao IN ('CIF', 'FOB', 'CIFD', 'RETIRA', 'SEM_FRETE', 'TERCEIROS')),
  ADD COLUMN IF NOT EXISTS vendedor_padrao_id UUID REFERENCES public.vendedores(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS regiao_id UUID REFERENCES public.regioes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS grupo_cliente_id UUID REFERENCES public.grupos_cliente(id) ON DELETE SET NULL;

COMMENT ON TABLE public.situacoes_venda IS 'Etapas do pedido (UNO CDW0022), da cotação ao faturamento';
COMMENT ON TABLE public.nops IS 'Natureza da operação (UNO CDW0018): CFOP e efeitos do faturamento';
COMMENT ON TABLE public.condicoes_pagamento IS 'Condições de pagamento (UNO CDW0006): parcelas, %, índice e vencimento';
COMMENT ON TABLE public.formas_pagamento IS 'Formas de pagamento (UNO CDW0007)';
COMMENT ON TABLE public.transportadoras IS 'Transportadoras (UNO CDW0008): código sequencial e CNPJ único';
COMMENT ON TABLE public.fornecedores IS 'Fornecedores (UNO CDW0003)';
COMMENT ON TABLE public.tabelas_preco IS 'Tabelas de preço (UNO CDW0203): limites de desconto e acréscimo';
COMMENT ON COLUMN public.clientes.bloqueado_faturamento IS 'Cliente bloqueado não pode ser faturado (UNO: situação Bloqueado)';

NOTIFY pgrst, 'reload schema';


-- ===================================================== supabase/migrations/20261202000000_cadastros_padrao_nops_condicoes.sql
-- Cadastros padrão: NOPs comuns de distribuidora, as 51 condições de pagamento
-- do UNO e a situação LIBERADO SEPARAÇÃO. Os dados são os mesmos de
-- src/domain/cadastros/padroesUno.ts. Nada é duplicado: cada registro só entra
-- se a empresa ainda não tem um com a mesma CFOP/descrição.

-- Situação "Liberado separação" (entre APROVADO e SEPARADO) ------------------
ALTER TABLE public.situacoes_venda DROP CONSTRAINT IF EXISTS situacoes_venda_etapa_check;
ALTER TABLE public.situacoes_venda ADD CONSTRAINT situacoes_venda_etapa_check CHECK (etapa IN (
  'cotacao', 'pedido', 'aguardando_aprovacao', 'aprovado', 'liberado_separacao', 'separado', 'faturado', 'entregue', 'cancelado', 'outra'
));

INSERT INTO public.situacoes_venda (organization_id, codigo, descricao, etapa, ordem, dias_aviso)
SELECT o.id, COALESCE((SELECT MAX(codigo) FROM public.situacoes_venda x WHERE x.organization_id = o.id), 0) + 1,
  'LIBERADO SEPARAÇÃO', 'liberado_separacao', 45, 1
FROM public.organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM public.situacoes_venda x
  WHERE x.organization_id = o.id AND (x.etapa = 'liberado_separacao' OR upper(x.descricao) = 'LIBERADO SEPARAÇÃO')
);

-- NOPs -------------------------------------------------------------------------
WITH padrao (n, cfop, descricao, tipo_nf, tipo_emitente, dentro_estado, atualiza_estoque, gera_contas_receber, gera_contas_pagar, estatistica_venda, atualiza_custo_medio, tipo_especial) AS (VALUES
  (1, '5.102', 'VENDA MERC.ADQ. BRASIL DENTRO ESTADO', 'saida', 'cliente', 'sim', TRUE, TRUE, FALSE, TRUE, FALSE, NULL),
  (2, '6.102', 'VENDA MERC.ADQ. BRASIL FORA ESTADO', 'saida', 'cliente', 'nao', TRUE, TRUE, FALSE, TRUE, FALSE, NULL),
  (3, '6.108', 'VENDA MERC.ADQ. NÃO CONTRIBUINTE FORA ESTADO', 'saida', 'cliente', 'nao', TRUE, TRUE, FALSE, TRUE, FALSE, NULL),
  (4, '5.405', 'VENDA MERC. COM ST (SUBSTITUÍDO) DENTRO ESTADO', 'saida', 'cliente', 'sim', TRUE, TRUE, FALSE, TRUE, FALSE, NULL),
  (5, '6.404', 'VENDA MERC. COM ST JÁ RETIDO FORA ESTADO', 'saida', 'cliente', 'nao', TRUE, TRUE, FALSE, TRUE, FALSE, NULL),
  (6, '5.922', 'FATURAMENTO P/ ENTREGA FUTURA DENTRO ESTADO', 'saida', 'cliente', 'sim', FALSE, TRUE, FALSE, TRUE, FALSE, 'entrega_futura'),
  (7, '6.922', 'FATURAMENTO P/ ENTREGA FUTURA FORA ESTADO', 'saida', 'cliente', 'nao', FALSE, TRUE, FALSE, TRUE, FALSE, 'entrega_futura'),
  (8, '5.117', 'REMESSA DE ENTREGA FUTURA DENTRO ESTADO', 'saida', 'cliente', 'sim', TRUE, FALSE, FALSE, FALSE, FALSE, 'remessa'),
  (9, '6.117', 'REMESSA DE ENTREGA FUTURA FORA ESTADO', 'saida', 'cliente', 'nao', TRUE, FALSE, FALSE, FALSE, FALSE, 'remessa'),
  (10, '5.910', 'BONIFICAÇÃO / BRINDE DENTRO ESTADO', 'saida', 'cliente', 'sim', TRUE, FALSE, FALSE, FALSE, FALSE, 'bonificacao'),
  (11, '6.910', 'BONIFICAÇÃO / BRINDE FORA ESTADO', 'saida', 'cliente', 'nao', TRUE, FALSE, FALSE, FALSE, FALSE, 'bonificacao'),
  (12, '5.949', 'OUTRA SAÍDA / REMESSA DENTRO ESTADO', 'saida', 'cliente', 'sim', TRUE, FALSE, FALSE, FALSE, FALSE, 'remessa'),
  (13, '6.949', 'OUTRA SAÍDA / REMESSA FORA ESTADO', 'saida', 'cliente', 'nao', TRUE, FALSE, FALSE, FALSE, FALSE, 'remessa'),
  (14, '5.202', 'DEVOLUÇÃO DE COMPRA DENTRO ESTADO', 'saida', 'fornecedor', 'sim', TRUE, FALSE, FALSE, FALSE, FALSE, 'retorno'),
  (15, '6.202', 'DEVOLUÇÃO DE COMPRA FORA ESTADO', 'saida', 'fornecedor', 'nao', TRUE, FALSE, FALSE, FALSE, FALSE, 'retorno'),
  (16, '1.202', 'DEVOLUÇÃO DE VENDA DENTRO ESTADO', 'entrada', 'cliente', 'sim', TRUE, FALSE, FALSE, FALSE, FALSE, 'devolucao'),
  (17, '2.202', 'DEVOLUÇÃO DE VENDA FORA ESTADO', 'entrada', 'cliente', 'nao', TRUE, FALSE, FALSE, FALSE, FALSE, 'devolucao'),
  (18, '1.102', 'COMPRA P/ COMERCIALIZAÇÃO DENTRO ESTADO', 'entrada', 'fornecedor', 'sim', TRUE, FALSE, TRUE, FALSE, TRUE, NULL),
  (19, '2.102', 'COMPRA P/ COMERCIALIZAÇÃO FORA ESTADO', 'entrada', 'fornecedor', 'nao', TRUE, FALSE, TRUE, FALSE, TRUE, NULL),
  (20, '1.403', 'COMPRA C/ ST P/ COMERCIALIZAÇÃO DENTRO ESTADO', 'entrada', 'fornecedor', 'sim', TRUE, FALSE, TRUE, FALSE, TRUE, NULL),
  (21, '2.403', 'COMPRA C/ ST P/ COMERCIALIZAÇÃO FORA ESTADO', 'entrada', 'fornecedor', 'nao', TRUE, FALSE, TRUE, FALSE, TRUE, NULL)
), faltando AS (
  SELECT o.id AS organization_id, p.*,
    ROW_NUMBER() OVER (PARTITION BY o.id ORDER BY p.n) AS seq
  FROM public.organizations o
  CROSS JOIN padrao p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.nops x
    WHERE x.organization_id = o.id AND regexp_replace(COALESCE(x.cfop, ''), '\D', '', 'g') = regexp_replace(p.cfop, '\D', '', 'g')
  )
)
INSERT INTO public.nops (organization_id, codigo, cfop, descricao, tipo_nf, tipo_emitente, dentro_estado, atualiza_estoque,
  gera_contas_receber, gera_contas_pagar, estatistica_venda, atualiza_custo_medio, tipo_especial)
SELECT f.organization_id,
  COALESCE((SELECT MAX(codigo) FROM public.nops x WHERE x.organization_id = f.organization_id), 0) + f.seq,
  f.cfop, f.descricao, f.tipo_nf, f.tipo_emitente, f.dentro_estado, f.atualiza_estoque,
  f.gera_contas_receber, f.gera_contas_pagar, f.estatistica_venda, f.atualiza_custo_medio, f.tipo_especial
FROM faltando f;

-- Condições de pagamento (51 do UNO) ------------------------------------------
WITH padrao (n, descricao, dias_parcelas, valor_minimo, forma) AS (VALUES
  (1, 'A VISTA', '{0}'::INTEGER[], 0.01, 'pix'),
  (2, 'ANTECIPADO E A VISTA', '{0}'::INTEGER[], 0.01, 'pix'),
  (3, 'ANTECIPADO E 28 DIAS', '{0,28}'::INTEGER[], 1000, 'boleto'),
  (4, 'A VISTA E 30 DIAS', '{0,30}'::INTEGER[], 0, 'boleto'),
  (5, 'A VISTA 28/35', '{0,28,35}'::INTEGER[], 3000, 'boleto'),
  (6, 'A VISTA 28/42', '{0,28,42}'::INTEGER[], 3000, 'boleto'),
  (7, 'A VISTA 28/42/56', '{0,28,42,56}'::INTEGER[], 0, 'boleto'),
  (8, 'A VISTA 30/45', '{0,30,45}'::INTEGER[], 3000, 'boleto'),
  (9, 'A VISTA 30/60', '{0,30,60}'::INTEGER[], 20000, 'boleto'),
  (10, '7 DIAS', '{7}'::INTEGER[], 1000, 'boleto'),
  (11, '10 DIAS', '{10}'::INTEGER[], 1000, 'boleto'),
  (12, '15 DIAS', '{15}'::INTEGER[], 1000, 'boleto'),
  (13, '21 DIAS', '{21}'::INTEGER[], 500, 'boleto'),
  (14, '28 DIAS', '{28}'::INTEGER[], 1, 'boleto'),
  (15, '30 DIAS', '{30}'::INTEGER[], 1, 'boleto'),
  (16, '35 DIAS', '{35}'::INTEGER[], 1000, 'boleto'),
  (17, '45 DIAS', '{45}'::INTEGER[], 1000, 'boleto'),
  (18, '60 DIAS', '{60}'::INTEGER[], 1, 'boleto'),
  (19, '90 DIAS', '{90}'::INTEGER[], 2000, 'boleto'),
  (20, '15/30/45', '{15,30,45}'::INTEGER[], 1500, 'boleto'),
  (21, '20/35/50/65/75', '{20,35,50,65,75}'::INTEGER[], 5000, 'boleto'),
  (22, '21/28/35', '{21,28,35}'::INTEGER[], 3000, 'boleto'),
  (23, '28/35', '{28,35}'::INTEGER[], 2000, 'boleto'),
  (24, '28/35/42', '{28,35,42}'::INTEGER[], 3000, 'boleto'),
  (25, '28/35/42/49', '{28,35,42,49}'::INTEGER[], 1, 'boleto'),
  (26, '28/35/42/49/56', '{28,35,42,49,56}'::INTEGER[], 5000, 'boleto'),
  (27, '28/35/42/49/56/70', '{28,35,42,49,56,70}'::INTEGER[], 200, 'boleto'),
  (28, '28/35/42/56', '{28,35,42,56}'::INTEGER[], 4000, 'boleto'),
  (29, '28/35/42/56/63', '{28,35,42,56,63}'::INTEGER[], 10000, 'boleto'),
  (30, '28/35/42/56/63/70', '{28,35,42,56,63,70}'::INTEGER[], 200, 'boleto'),
  (31, '28/35/42/56/70', '{28,35,42,56,70}'::INTEGER[], 200, 'boleto'),
  (32, '28/42', '{28,42}'::INTEGER[], 1000, 'boleto'),
  (33, '28/42/56', '{28,42,56}'::INTEGER[], 3000, 'boleto'),
  (34, '28/42/56/70/84', '{28,42,56,70,84}'::INTEGER[], 5000, 'boleto'),
  (35, '28/56', '{28,56}'::INTEGER[], 2000, 'boleto'),
  (36, '28/56/84', '{28,56,84}'::INTEGER[], 3000, 'boleto'),
  (37, '30/45', '{30,45}'::INTEGER[], 2000, 'boleto'),
  (38, '30/45/60', '{30,45,60}'::INTEGER[], 3000, 'boleto'),
  (39, '30/45/60/75', '{30,45,60,75}'::INTEGER[], 1, 'boleto'),
  (40, '30/45/60/75/90', '{30,45,60,75,90}'::INTEGER[], 4000, 'boleto'),
  (41, '30/45/60/75/90/105/120', '{30,45,60,75,90,105,120}'::INTEGER[], 0, 'boleto'),
  (42, '30/45/75', '{30,45,75}'::INTEGER[], 5000, 'boleto'),
  (43, '30/50/70', '{30,50,70}'::INTEGER[], 5000, 'boleto'),
  (44, '30/60', '{30,60}'::INTEGER[], 2000, 'boleto'),
  (45, '30/60/90', '{30,60,90}'::INTEGER[], 5000, 'boleto'),
  (46, '30/60/90/120', '{30,60,90,120}'::INTEGER[], 40000, 'boleto'),
  (47, '30/60/90/120/150', '{30,60,90,120,150}'::INTEGER[], 0, 'boleto'),
  (48, '35/45', '{35,45}'::INTEGER[], 2000, 'boleto'),
  (49, '35/45/60', '{35,45,60}'::INTEGER[], 3000, 'boleto'),
  (50, 'CARTÃO', '{0}'::INTEGER[], 500, 'cartao_credito'),
  (51, 'SP 0', '{0}'::INTEGER[], 0, 'boleto')
), faltando AS (
  SELECT o.id AS organization_id, p.*,
    ROW_NUMBER() OVER (PARTITION BY o.id ORDER BY p.n) AS seq
  FROM public.organizations o
  CROSS JOIN padrao p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.condicoes_pagamento x
    WHERE x.organization_id = o.id AND upper(x.descricao) = p.descricao
  )
)
INSERT INTO public.condicoes_pagamento (organization_id, codigo, descricao, dias_parcelas, valor_minimo, forma_pagamento_padrao_id)
SELECT f.organization_id,
  COALESCE((SELECT MAX(codigo) FROM public.condicoes_pagamento x WHERE x.organization_id = f.organization_id), 0) + f.seq,
  f.descricao, f.dias_parcelas, f.valor_minimo,
  (SELECT fp.id FROM public.formas_pagamento fp
    WHERE fp.organization_id = f.organization_id AND fp.tipo = f.forma AND fp.ativo
    ORDER BY fp.codigo LIMIT 1)
FROM faltando f;


-- ===================================================== supabase/migrations/20261203000000_estoque.sql
-- Estoque dos produtos do catálogo.
-- O saldo fica em catalogo_itens.estoque_atual e só muda por movimento (entrada, saída,
-- ajuste de contagem ou faturamento de pedido). Cada movimento guarda o saldo depois dele,
-- então o histórico mostra de onde veio cada número.

ALTER TABLE public.catalogo_itens
  ADD COLUMN IF NOT EXISTS estoque_atual NUMERIC(14, 4) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estoque_minimo NUMERIC(14, 4) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS controla_estoque BOOLEAN NOT NULL DEFAULT TRUE;

-- Marca se o pedido já baixou o estoque, para não baixar duas vezes nem esquecer o estorno.
ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS estoque_baixado BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.estoque_movimentos (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  catalogo_item_id UUID NOT NULL REFERENCES public.catalogo_itens(id) ON DELETE CASCADE,
  codigo TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida', 'ajuste', 'baixa_pedido', 'estorno_pedido')),
  -- Quantidade com sinal: entrada positiva, saída negativa.
  quantidade NUMERIC(14, 4) NOT NULL CHECK (quantidade <> 0),
  saldo_apos NUMERIC(14, 4),
  motivo TEXT,
  pedido_id UUID REFERENCES public.pedidos(id) ON DELETE SET NULL,
  num_pedido TEXT,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_estoque_mov_item ON public.estoque_movimentos (catalogo_item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_estoque_mov_pedido ON public.estoque_movimentos (pedido_id);

-- Todo movimento atualiza o saldo do item e grava o saldo resultante.
CREATE OR REPLACE FUNCTION public.estoque_aplicar_movimento()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  novo_saldo NUMERIC(14, 4);
BEGIN
  UPDATE public.catalogo_itens
     SET estoque_atual = estoque_atual + NEW.quantidade,
         updated_at = NOW()
   WHERE id = NEW.catalogo_item_id
  RETURNING estoque_atual INTO novo_saldo;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto do estoque não encontrado';
  END IF;
  NEW.saldo_apos := novo_saldo;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS estoque_movimentos_aplicar ON public.estoque_movimentos;
CREATE TRIGGER estoque_movimentos_aplicar
  BEFORE INSERT ON public.estoque_movimentos
  FOR EACH ROW EXECUTE FUNCTION public.estoque_aplicar_movimento();

-- Faturar ou entregar o pedido baixa o estoque dos itens do catálogo (quando a NOP
-- atualiza estoque, ou quando não tem NOP). Voltar o pedido para aberto ou cancelar estorna.
CREATE OR REPLACE FUNCTION public.estoque_pedido_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  st TEXT := upper(trim(coalesce(NEW.status, '')));
  deve_baixar BOOLEAN;
  nop_ok BOOLEAN := TRUE;
  item JSONB;
  cat RECORD;
  qtd NUMERIC;
  -- A coluna do número do pedido foi criada como numPedido em alguns bancos e numpedido em outros.
  num TEXT := coalesce(to_jsonb(NEW)->>'numPedido', to_jsonb(NEW)->>'numpedido', '');
BEGIN
  -- Quem diz se já baixou é o banco, nunca o valor que o app mandou (pode estar velho).
  IF TG_OP = 'INSERT' THEN
    NEW.estoque_baixado := FALSE;
    RETURN NEW;
  END IF;
  NEW.estoque_baixado := coalesce(OLD.estoque_baixado, FALSE);

  IF NEW.wallet_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.nop_id IS NOT NULL THEN
    SELECT coalesce(atualiza_estoque, TRUE) INTO nop_ok FROM public.nops WHERE id = NEW.nop_id;
    nop_ok := coalesce(nop_ok, TRUE);
  END IF;

  deve_baixar := nop_ok AND st IN ('FATURADO', 'ENTREGUE');

  IF deve_baixar AND NOT coalesce(NEW.estoque_baixado, FALSE) THEN
    FOR item IN SELECT * FROM jsonb_array_elements(coalesce(NEW.itens, '[]'::jsonb)) LOOP
      qtd := coalesce(nullif(item->>'quantidade', '')::NUMERIC, 0);
      CONTINUE WHEN qtd <= 0;
      SELECT id, codigo, organization_id INTO cat
        FROM public.catalogo_itens c
       WHERE c.wallet_id = NEW.wallet_id
         AND c.controla_estoque
         AND (
           (item->>'catalogo_item_id' IS NOT NULL AND c.id::TEXT = item->>'catalogo_item_id')
           OR upper(trim(c.codigo)) = upper(trim(coalesce(item->>'codigo', '')))
         )
       LIMIT 1;
      CONTINUE WHEN cat.id IS NULL;
      INSERT INTO public.estoque_movimentos (catalogo_item_id, codigo, tipo, quantidade, motivo, pedido_id, num_pedido, wallet_id, organization_id)
      VALUES (cat.id, cat.codigo, 'baixa_pedido', -qtd, 'Pedido ' || num || ' ' || initcap(lower(st)), NEW.id, nullif(num, ''), NEW.wallet_id, cat.organization_id);
    END LOOP;
    NEW.estoque_baixado := TRUE;
  ELSIF NOT deve_baixar AND coalesce(NEW.estoque_baixado, FALSE) THEN
    -- Devolve exatamente o que este pedido baixou, sem olhar os itens de agora.
    INSERT INTO public.estoque_movimentos (catalogo_item_id, codigo, tipo, quantidade, motivo, pedido_id, num_pedido, wallet_id, organization_id)
    SELECT m.catalogo_item_id, m.codigo, 'estorno_pedido', -sum(m.quantidade),
           'Pedido ' || num || ' voltou para ' || coalesce(NEW.status, '(sem status)'),
           NEW.id, nullif(num, ''), m.wallet_id, m.organization_id
      FROM public.estoque_movimentos m
     WHERE m.pedido_id = NEW.id AND m.tipo IN ('baixa_pedido', 'estorno_pedido')
     GROUP BY m.catalogo_item_id, m.codigo, m.wallet_id, m.organization_id
    HAVING sum(m.quantidade) <> 0;
    NEW.estoque_baixado := FALSE;
  END IF;
  RETURN NEW;
END;
$$;

-- AFTER não pode mudar NEW, e BEFORE INSERT ainda não tem a linha do pedido para a FK.
-- Por isso: BEFORE UPDATE faz tudo; no INSERT, um AFTER chama um UPDATE que passa por aqui.
DROP TRIGGER IF EXISTS pedidos_estoque_status ON public.pedidos;
CREATE TRIGGER pedidos_estoque_status
  BEFORE INSERT OR UPDATE ON public.pedidos
  FOR EACH ROW EXECUTE FUNCTION public.estoque_pedido_status();

CREATE OR REPLACE FUNCTION public.estoque_pedido_inserido()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF upper(trim(coalesce(NEW.status, ''))) IN ('FATURADO', 'ENTREGUE') THEN
    UPDATE public.pedidos SET status = status WHERE id = NEW.id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS pedidos_estoque_inserido ON public.pedidos;
CREATE TRIGGER pedidos_estoque_inserido
  AFTER INSERT ON public.pedidos
  FOR EACH ROW EXECUTE FUNCTION public.estoque_pedido_inserido();

-- Acesso: quem vê a carteira vê os movimentos. Lançar à mão só entrada, saída e ajuste;
-- baixa e estorno de pedido vêm só do banco. Movimento não se edita nem se apaga.
ALTER TABLE public.estoque_movimentos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Estoque movimentos ver" ON public.estoque_movimentos;
CREATE POLICY "Estoque movimentos ver" ON public.estoque_movimentos FOR SELECT
USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);

DROP POLICY IF EXISTS "Estoque movimentos lancar" ON public.estoque_movimentos;
CREATE POLICY "Estoque movimentos lancar" ON public.estoque_movimentos FOR INSERT
WITH CHECK (
  created_by = auth.uid()
  AND tipo IN ('entrada', 'saida', 'ajuste')
  AND pedido_id IS NULL
  AND public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);

-- Mínimo e "controla estoque" podem ser editados por quem acessa a carteira, sem exigir ser o dono do item.
DROP POLICY IF EXISTS "Catalog items update owner" ON public.catalogo_itens;
DROP POLICY IF EXISTS "Catalog items update wallet" ON public.catalogo_itens;
CREATE POLICY "Catalog items update wallet" ON public.catalogo_itens FOR UPDATE
USING (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
)
WITH CHECK (
  public.wallet_belongs_to_org(wallet_id, organization_id)
  AND public.can_access_wallet(wallet_id)
);

-- O saldo só muda por movimento: um UPDATE direto em estoque_atual volta ao valor antigo.
CREATE OR REPLACE FUNCTION public.catalogo_itens_protege_saldo()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.estoque_atual IS DISTINCT FROM OLD.estoque_atual
     AND pg_trigger_depth() = 1 THEN
    NEW.estoque_atual := OLD.estoque_atual;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS catalogo_itens_saldo ON public.catalogo_itens;
CREATE TRIGGER catalogo_itens_saldo
  BEFORE UPDATE ON public.catalogo_itens
  FOR EACH ROW EXECUTE FUNCTION public.catalogo_itens_protege_saldo();

NOTIFY pgrst, 'reload schema';


-- ===================================================== supabase/migrations/20261203000001_estoque_chave.sql
-- Chave para ligar o estoque por empresa. Começa DESLIGADA: enquanto o estoque oficial
-- estiver em outro sistema, faturar pedido aqui não baixa nada. Movimentos à mão continuam.
-- Ao ligar, só os pedidos faturados dali em diante baixam.

CREATE TABLE IF NOT EXISTS public.estoque_config (
  organization_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  ligado BOOLEAN NOT NULL DEFAULT FALSE,
  ligado_em TIMESTAMPTZ,
  updated_by UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.estoque_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Estoque config ver" ON public.estoque_config;
CREATE POLICY "Estoque config ver" ON public.estoque_config FOR SELECT
USING (public.is_org_member(organization_id));

DROP POLICY IF EXISTS "Estoque config criar" ON public.estoque_config;
CREATE POLICY "Estoque config criar" ON public.estoque_config FOR INSERT
WITH CHECK (public.is_org_admin_or_owner(organization_id));

DROP POLICY IF EXISTS "Estoque config alterar" ON public.estoque_config;
CREATE POLICY "Estoque config alterar" ON public.estoque_config FOR UPDATE
USING (public.is_org_admin_or_owner(organization_id))
WITH CHECK (public.is_org_admin_or_owner(organization_id));

CREATE OR REPLACE FUNCTION public.estoque_ligado(org UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce((SELECT ligado FROM public.estoque_config WHERE organization_id = org), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.estoque_pedido_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  st TEXT := upper(trim(coalesce(NEW.status, '')));
  deve_baixar BOOLEAN;
  nop_ok BOOLEAN := TRUE;
  item JSONB;
  cat RECORD;
  qtd NUMERIC;
  -- A coluna do número do pedido foi criada como numPedido em alguns bancos e numpedido em outros.
  num TEXT := coalesce(to_jsonb(NEW)->>'numPedido', to_jsonb(NEW)->>'numpedido', '');
BEGIN
  -- Quem diz se já baixou é o banco, nunca o valor que o app mandou (pode estar velho).
  IF TG_OP = 'INSERT' THEN
    NEW.estoque_baixado := FALSE;
    RETURN NEW;
  END IF;
  NEW.estoque_baixado := coalesce(OLD.estoque_baixado, FALSE);

  IF NEW.wallet_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.nop_id IS NOT NULL THEN
    SELECT coalesce(atualiza_estoque, TRUE) INTO nop_ok FROM public.nops WHERE id = NEW.nop_id;
    nop_ok := coalesce(nop_ok, TRUE);
  END IF;

  deve_baixar := nop_ok AND st IN ('FATURADO', 'ENTREGUE');

  -- Só baixa quando o pedido acabou de chegar em Faturado/Entregue (mudou de status agora,
  -- ou foi criado assim: esse caminho chega aqui pelo gatilho do INSERT, em profundidade 2).
  -- Pedido faturado antes de ligar o estoque não baixa só porque foi editado depois.
  IF deve_baixar AND NOT coalesce(NEW.estoque_baixado, FALSE)
     AND (pg_trigger_depth() > 1 OR upper(trim(coalesce(OLD.status, ''))) NOT IN ('FATURADO', 'ENTREGUE')) THEN
    FOR item IN SELECT * FROM jsonb_array_elements(coalesce(NEW.itens, '[]'::jsonb)) LOOP
      qtd := coalesce(nullif(item->>'quantidade', '')::NUMERIC, 0);
      CONTINUE WHEN qtd <= 0;
      SELECT id, codigo, organization_id INTO cat
        FROM public.catalogo_itens c
       WHERE c.wallet_id = NEW.wallet_id
         AND c.controla_estoque
         AND public.estoque_ligado(c.organization_id)
         AND (
           (item->>'catalogo_item_id' IS NOT NULL AND c.id::TEXT = item->>'catalogo_item_id')
           OR upper(trim(c.codigo)) = upper(trim(coalesce(item->>'codigo', '')))
         )
       LIMIT 1;
      CONTINUE WHEN cat.id IS NULL;
      INSERT INTO public.estoque_movimentos (catalogo_item_id, codigo, tipo, quantidade, motivo, pedido_id, num_pedido, wallet_id, organization_id)
      VALUES (cat.id, cat.codigo, 'baixa_pedido', -qtd, 'Pedido ' || num || ' ' || initcap(lower(st)), NEW.id, nullif(num, ''), NEW.wallet_id, cat.organization_id);
    END LOOP;
    -- Só marca como baixado se baixou algo (com o estoque desligado não baixa nada).
    NEW.estoque_baixado := EXISTS (SELECT 1 FROM public.estoque_movimentos m WHERE m.pedido_id = NEW.id AND m.tipo = 'baixa_pedido');
  ELSIF NOT deve_baixar AND coalesce(NEW.estoque_baixado, FALSE) THEN
    -- Devolve exatamente o que este pedido baixou, sem olhar os itens de agora.
    INSERT INTO public.estoque_movimentos (catalogo_item_id, codigo, tipo, quantidade, motivo, pedido_id, num_pedido, wallet_id, organization_id)
    SELECT m.catalogo_item_id, m.codigo, 'estorno_pedido', -sum(m.quantidade),
           'Pedido ' || num || ' voltou para ' || coalesce(NEW.status, '(sem status)'),
           NEW.id, nullif(num, ''), m.wallet_id, m.organization_id
      FROM public.estoque_movimentos m
     WHERE m.pedido_id = NEW.id AND m.tipo IN ('baixa_pedido', 'estorno_pedido')
     GROUP BY m.catalogo_item_id, m.codigo, m.wallet_id, m.organization_id
    HAVING sum(m.quantidade) <> 0;
    NEW.estoque_baixado := FALSE;
  END IF;
  RETURN NEW;
END;
$$;

-- O que foi baixado entre rodar o SQL do estoque e esta chave volta (estoque ainda não estava em uso).
INSERT INTO public.estoque_movimentos (catalogo_item_id, codigo, tipo, quantidade, motivo, pedido_id, num_pedido, wallet_id, organization_id)
SELECT m.catalogo_item_id, m.codigo, 'estorno_pedido', -sum(m.quantidade), 'Estoque desligado: devolve baixa automática',
       m.pedido_id, max(m.num_pedido), m.wallet_id, m.organization_id
  FROM public.estoque_movimentos m
 WHERE m.tipo IN ('baixa_pedido', 'estorno_pedido') AND m.pedido_id IS NOT NULL
   AND NOT public.estoque_ligado(m.organization_id)
 GROUP BY m.catalogo_item_id, m.codigo, m.pedido_id, m.wallet_id, m.organization_id
HAVING sum(m.quantidade) <> 0;

ALTER TABLE public.pedidos DISABLE TRIGGER pedidos_estoque_status;
UPDATE public.pedidos SET estoque_baixado = FALSE WHERE estoque_baixado;
ALTER TABLE public.pedidos ENABLE TRIGGER pedidos_estoque_status;

NOTIFY pgrst, 'reload schema';


-- ===================================================== supabase/migrations/20261203000002_carteira_vendedor.sql
-- Carteira = carteira do vendedor (no UNO, os clientes com aquele Vendedor Padrão).
-- Cada carteira ganha um vendedor responsável; o cliente da carteira fica com esse vendedor.

ALTER TABLE public.wallets
  ADD COLUMN IF NOT EXISTS vendedor_id UUID REFERENCES public.vendedores(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS wallets_vendedor_id_idx ON public.wallets (vendedor_id);

-- Só dono e administrador da empresa escolhem o responsável, e só um vendedor da mesma empresa.
CREATE OR REPLACE FUNCTION public.definir_vendedor_carteira(p_wallet UUID, p_vendedor UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org UUID;
BEGIN
  SELECT organization_id INTO v_org FROM public.wallets WHERE id = p_wallet;
  IF v_org IS NULL THEN
    RAISE EXCEPTION 'Carteira não encontrada';
  END IF;
  IF NOT public.is_org_admin_or_owner(v_org) THEN
    RAISE EXCEPTION 'Só o dono ou um administrador da empresa pode escolher o vendedor da carteira';
  END IF;
  IF p_vendedor IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.vendedores WHERE id = p_vendedor AND organization_id = v_org
  ) THEN
    RAISE EXCEPTION 'Vendedor de outra empresa';
  END IF;
  UPDATE public.wallets SET vendedor_id = p_vendedor WHERE id = p_wallet;
END;
$$;

REVOKE ALL ON FUNCTION public.definir_vendedor_carteira(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.definir_vendedor_carteira(UUID, UUID) TO authenticated;


-- ===================================================== supabase/migrations/20261204000000_catalogo_ncm.sql
-- NCM do item no catálogo: preenchido sozinho com o NCM que vem no PDF importado.
ALTER TABLE public.catalogo_itens ADD COLUMN IF NOT EXISTS ncm text;


-- ===================================================== supabase/migrations/20261204000001_organizacao_logo.sql
-- Logo da empresa (Perfil > Minha Empresa), impressa no cabeçalho do orçamento e do pedido.
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS logo_url text;


-- ===================================================== supabase/migrations/20261204000002_padroes_orcamento.sql
-- Padrões do orçamento (Cadastros > Padrões do orçamento): prazo de entrega em dias e obs padrão.
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS prazo_entrega_padrao_dias integer,
  ADD COLUMN IF NOT EXISTS obs_padrao_orcamento text;


-- ===================================================== supabase/migrations/20261204000003_frete_padrao_orcamento.sql
-- Tipo de frete padrão dos orçamentos novos (Cadastros > Padrões do orçamento).
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS tipo_frete_padrao text;


-- ===================================================== catálogo do site (repo fortifica)
-- Fortifica Gestão · Fase 1: catálogo do site no banco
--
-- Roda no Supabase da cópia separada do CRM1 (depois das migrações do CRM1, que criam
-- organizations, organization_members e as funções is_org_member / is_org_admin_or_owner).
-- Sem planos de assinatura: só níveis de acesso.
--
-- Quem faz o quê:
--   anon (site, no build) ......... lê só produtos ativos, pela view catalogo_site
--   owner / admin ................. edita e publica o catálogo
--   seller / viewer ............... só lê
--
-- As medidas de norma (porca, arruela, rosca) continuam no código do site (src/three/dimensoes.ts).

-- ------------------------------------------------------------------ produtos
create table if not exists public.catalogo_produtos (
  id                 text primary key,                 -- slug estável, ex.: parafuso-a325-rp
  organization_id    uuid not null references public.organizations(id) on delete cascade,
  linha              text not null check (linha in ('parafuso', 'barra', 'porca', 'arruela')),
  nome               text not null,
  codigo_base        text not null default '',
  descricao_curta    text not null default '',
  descricao_completa text not null default '',
  imagem             text not null default '',
  info_tecnica       jsonb not null default '[]'::jsonb, -- [{label, value}]
  aplicacoes         text[] not null default '{}',
  relacionados       text[] not null default '{}',     -- ids de outros produtos
  ativo              boolean not null default true,
  ordem              integer not null default 0,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  atualizado_por     uuid references auth.users(id)
);

create index if not exists catalogo_produtos_org_idx on public.catalogo_produtos (organization_id, linha, ordem);

-- ------------------------------------------------------------------ opções (bitola, comprimento, acabamento)
create table if not exists public.catalogo_opcoes (
  id          bigint generated always as identity primary key,
  produto_id  text not null references public.catalogo_produtos(id) on delete cascade on update cascade,
  tipo        text not null check (tipo in ('bitola', 'comprimento', 'acabamento')),
  valor       text not null,
  ordem       integer not null default 0,
  unique (produto_id, tipo, valor)
);

create index if not exists catalogo_opcoes_produto_idx on public.catalogo_opcoes (produto_id, tipo, ordem);

-- ------------------------------------------------------------------ variantes (o item vendável, ponte com o CRM)
-- Fica vazia na fase 1. A regra fixa do código do item (código base + bitola + comprimento +
-- acabamento) ainda será definida; aí cada variante recebe código, NCM, preço e estoque.
create table if not exists public.catalogo_variantes (
  id           uuid primary key default gen_random_uuid(),
  produto_id   text not null references public.catalogo_produtos(id) on delete cascade on update cascade,
  bitola       text not null,
  comprimento  text not null default '',
  acabamento   text not null default '',
  codigo       text not null,
  ncm          text,
  unidade      text not null default 'PC',
  peso_kg      numeric(12, 4),
  preco        numeric(14, 4),
  ativo        boolean not null default true,
  criado_em    timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (produto_id, bitola, comprimento, acabamento),
  unique (codigo)
);

-- ------------------------------------------------------------------ conjuntos ("Monte seu conjunto")
create table if not exists public.catalogo_kits (
  id               text primary key,                   -- ex.: a325-rp
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  nome             text not null,
  parafuso_id      text not null references public.catalogo_produtos(id) on update cascade,
  arruela_id       text not null references public.catalogo_produtos(id) on update cascade,
  porca_id         text not null references public.catalogo_produtos(id) on update cascade,
  bitola_padrao    text not null default '',          -- bitola que já vem marcada
  nota             text not null default '',
  ativo            boolean not null default true,
  ordem            integer not null default 0,
  atualizado_em    timestamptz not null default now()
);

-- ------------------------------------------------------------------ contatos do site (antiga aba CONFIGURACOES)
create table if not exists public.site_config (
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  chave            text not null check (chave in ('whatsapp', 'telefone', 'email', 'instagram', 'horario')),
  valor            text not null default '',
  atualizado_em    timestamptz not null default now(),
  primary key (organization_id, chave)
);

-- ------------------------------------------------------------------ publicações
create table if not exists public.catalogo_publicacoes (
  id               bigint generated always as identity primary key,
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  publicado_em     timestamptz not null default now(),
  publicado_por    uuid references auth.users(id),
  resumo           jsonb not null default '{}'::jsonb, -- ex.: {"produtos": 18, "alterados": ["porca-a563"]}
  deploy           text                                -- id ou URL do deploy disparado
);

-- ------------------------------------------------------------------ atualizado_em automático
create or replace function public.catalogo_tocar()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists catalogo_produtos_tocar on public.catalogo_produtos;
create trigger catalogo_produtos_tocar before update on public.catalogo_produtos
  for each row execute function public.catalogo_tocar();
drop trigger if exists catalogo_variantes_tocar on public.catalogo_variantes;
create trigger catalogo_variantes_tocar before update on public.catalogo_variantes
  for each row execute function public.catalogo_tocar();
drop trigger if exists catalogo_kits_tocar on public.catalogo_kits;
create trigger catalogo_kits_tocar before update on public.catalogo_kits
  for each row execute function public.catalogo_tocar();
drop trigger if exists site_config_tocar on public.site_config;
create trigger site_config_tocar before update on public.site_config
  for each row execute function public.catalogo_tocar();

-- ------------------------------------------------------------------ segurança (RLS)
alter table public.catalogo_produtos    enable row level security;
alter table public.catalogo_opcoes      enable row level security;
alter table public.catalogo_variantes   enable row level security;
alter table public.catalogo_kits        enable row level security;
alter table public.site_config          enable row level security;
alter table public.catalogo_publicacoes enable row level security;

-- Permissões de tabela (a RLS abaixo decide as linhas).
grant select on public.catalogo_produtos, public.catalogo_opcoes, public.catalogo_kits, public.site_config to anon;
grant select, insert, update, delete on public.catalogo_produtos, public.catalogo_opcoes, public.catalogo_variantes,
  public.catalogo_kits, public.site_config, public.catalogo_publicacoes to authenticated;

-- Leitura pública só do que está ativo (o site lê no build com a chave anon).
drop policy if exists "site le produtos ativos" on public.catalogo_produtos;
create policy "site le produtos ativos" on public.catalogo_produtos
  for select to anon using (ativo);
drop policy if exists "site le opcoes de produtos ativos" on public.catalogo_opcoes;
create policy "site le opcoes de produtos ativos" on public.catalogo_opcoes
  for select to anon using (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and p.ativo));
drop policy if exists "site le kits ativos" on public.catalogo_kits;
create policy "site le kits ativos" on public.catalogo_kits
  for select to anon using (ativo);
drop policy if exists "site le contatos" on public.site_config;
create policy "site le contatos" on public.site_config
  for select to anon using (true);
-- Variantes (preço, estoque) e publicações não são públicas.

-- Membros da empresa leem tudo; owner/admin editam.
do $$
declare t text;
begin
  foreach t in array array['catalogo_produtos', 'catalogo_kits', 'site_config', 'catalogo_publicacoes'] loop
    execute format('drop policy if exists "membros leem" on public.%I', t);
    execute format('create policy "membros leem" on public.%I for select to authenticated using (public.is_org_member(organization_id))', t);
    execute format('drop policy if exists "admin edita" on public.%I', t);
    execute format('create policy "admin edita" on public.%I for all to authenticated using (public.is_org_admin_or_owner(organization_id)) with check (public.is_org_admin_or_owner(organization_id))', t);
  end loop;

  foreach t in array array['catalogo_opcoes', 'catalogo_variantes'] loop
    execute format('drop policy if exists "membros leem" on public.%I', t);
    execute format('create policy "membros leem" on public.%I for select to authenticated using (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and public.is_org_member(p.organization_id)))', t);
    execute format('drop policy if exists "admin edita" on public.%I', t);
    execute format('create policy "admin edita" on public.%I for all to authenticated using (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and public.is_org_admin_or_owner(p.organization_id))) with check (exists (select 1 from public.catalogo_produtos p where p.id = produto_id and public.is_org_admin_or_owner(p.organization_id)))', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ view no formato que o site já usa
-- Mesmo formato de src/data/produtos.json, para o site não mudar nada além da origem dos dados.
create or replace view public.catalogo_site
with (security_invoker = true) as
select
  p.id,
  p.linha                as "productType",
  p.codigo_base          as "baseCode",
  p.nome                 as "name",
  p.imagem               as "image",
  p.descricao_curta      as "shortDescription",
  p.descricao_completa   as "longDescription",
  jsonb_build_object(
    'diameters', coalesce((select jsonb_agg(o.valor order by o.ordem, o.id) from public.catalogo_opcoes o where o.produto_id = p.id and o.tipo = 'bitola'), '[]'::jsonb),
    'lengths',   (select jsonb_agg(o.valor order by o.ordem, o.id) from public.catalogo_opcoes o where o.produto_id = p.id and o.tipo = 'comprimento'),
    'finishes',  coalesce((select jsonb_agg(o.valor order by o.ordem, o.id) from public.catalogo_opcoes o where o.produto_id = p.id and o.tipo = 'acabamento'), '[]'::jsonb)
  )                      as "configurableOptions",
  p.info_tecnica         as "technicalInfo",
  to_jsonb(p.aplicacoes) as "applicationsList",
  to_jsonb(p.relacionados) as "relatedProducts",
  p.ativo                as "active",
  p.ordem
from public.catalogo_produtos p
where p.ativo;

grant select on public.catalogo_site to anon, authenticated;

-- Conjuntos no formato que a home usa.
create or replace view public.catalogo_kits_site
with (security_invoker = true) as
select k.id, k.nome as rotulo, array[k.parafuso_id, k.arruela_id, k.porca_id] as ids,
       k.bitola_padrao as padrao, k.nota, k.ordem
from public.catalogo_kits k
where k.ativo;

grant select on public.catalogo_kits_site to anon, authenticated;
