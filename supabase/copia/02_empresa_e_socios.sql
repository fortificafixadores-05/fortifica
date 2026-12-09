-- Fortifica Gestão · passo 2: cria a empresa e liga os sócios como donos (owner).
--
-- Antes: em Authentication > Users > Add user, crie o usuário de cada sócio (e-mail e senha).
-- Depois: troque os e-mails abaixo e rode este arquivo uma vez no SQL Editor.
-- Pode rodar de novo para incluir outro sócio: o que já existe não é duplicado.

create temporary table _socios (email text, nome text) on commit drop;
insert into _socios values
  ('EMAIL-DO-VITOR@exemplo.com', 'Vitor'),
  ('EMAIL-DO-SOCIO@exemplo.com', 'Sócio');

do $$
declare
  dono uuid;
  org uuid;
  s record;
  u uuid;
begin
  -- todos os e-mails precisam existir no Supabase Auth
  for s in select * from _socios loop
    if not exists (select 1 from auth.users where lower(email) = lower(s.email)) then
      raise exception 'Usuário % não existe em Authentication > Users. Crie antes de rodar.', s.email;
    end if;
  end loop;

  select id into org from public.organizations limit 1;
  if (select count(*) from public.organizations) > 1 then
    raise exception 'Há mais de uma empresa no banco; esta cópia deve ter só a Fortifica.';
  end if;

  if org is null then
    select u2.id into dono from auth.users u2 join _socios x on lower(x.email) = lower(u2.email) limit 1;
    insert into public.organizations (name, owner_id, account_type, cnpj, razao_social, cep, logradouro, numero, complemento, bairro, cidade, uf)
    values ('Fortifica Fixadores', dono, 'company', '70.475.996/0001-77', '70.475.996 ELISA ARAUJO DOS PASSOS',
            '08381-583', 'Rua da Engrenagem', '13', 'Galpão 13a', 'Jardim Alto Alegre (São Rafael)', 'São Paulo', 'SP')
    returning id into org;
  end if;

  for s in select * from _socios loop
    select id into u from auth.users where lower(email) = lower(s.email);

    insert into public.profiles (id, nome, email) values (u, s.nome, s.email)
    on conflict (id) do nothing;

    if not exists (select 1 from public.organization_members where organization_id = org and user_id = u) then
      insert into public.organization_members (organization_id, user_id, role, status) values (org, u, 'owner', 'active');
    else
      update public.organization_members set role = 'owner', status = 'active' where organization_id = org and user_id = u;
    end if;

    if not exists (select 1 from public.wallets where owner_id = u and organization_id = org) then
      insert into public.wallets (name, owner_id, organization_id, created_by) values ('Carteira Principal', u, org, u);
    end if;
  end loop;

  raise notice 'Empresa % pronta com % sócio(s).', org, (select count(*) from _socios);
end $$;
