-- Banco da D'Alicia. Cole tudo no SQL Editor do Supabase e clique em Run.
-- Crie o login dela ANTES (Authentication > Users): quem existir neste momento
-- passa a ser administrador. Pode rodar de novo sem perder dados.

-- Uma única linha guarda o cadastro: produtos, cursos e regras
create table if not exists public.catalogo (
  id int primary key default 1 check (id = 1),
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

-- Quem pode alterar o cadastro
create table if not exists public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.catalogo enable row level security;
alter table public.administradores enable row level security;

revoke all on public.catalogo, public.administradores from anon, authenticated;
grant select on public.catalogo to anon, authenticated;
grant insert, update on public.catalogo to authenticated;
grant select on public.administradores to authenticated;

drop policy if exists "cada um ve o proprio registro" on public.administradores;
create policy "cada um ve o proprio registro" on public.administradores
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "todos leem o cardapio" on public.catalogo;
create policy "todos leem o cardapio" on public.catalogo
  for select to anon, authenticated using (true);

drop policy if exists "so admin cria" on public.catalogo;
create policy "so admin cria" on public.catalogo
  for insert to authenticated
  with check (exists (select 1 from public.administradores a where a.user_id = auth.uid()));

drop policy if exists "so admin altera" on public.catalogo;
create policy "so admin altera" on public.catalogo
  for update to authenticated
  using (exists (select 1 from public.administradores a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.administradores a where a.user_id = auth.uid()));

-- Cupons ficam separados: o público não consegue listar os códigos
create table if not exists public.cupons (
  codigo text primary key check (codigo ~ '^[A-Z0-9]{3,20}$'),
  tipo text not null check (tipo in ('percentual', 'valor')),
  desconto numeric not null check (desconto > 0),
  validade date not null,
  oculto boolean not null default false,
  check (tipo = 'valor' or desconto <= 100)
);

-- Orçamentos feitos no site: o cliente só envia, só a dona lê
create table if not exists public.orcamentos (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  dados jsonb not null check (pg_column_size(dados) < 20000),
  status text not null default 'novo' check (status in ('novo', 'pedido', 'cancelado'))
);

alter table public.cupons enable row level security;
alter table public.orcamentos enable row level security;

revoke all on public.cupons, public.orcamentos from anon, authenticated;
grant select, insert, update, delete on public.cupons to authenticated;
grant insert (dados) on public.orcamentos to anon, authenticated;
grant select, update, delete on public.orcamentos to authenticated;

drop policy if exists "so admin nos cupons" on public.cupons;
create policy "so admin nos cupons" on public.cupons
  for all to authenticated
  using (exists (select 1 from public.administradores a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.administradores a where a.user_id = auth.uid()));

drop policy if exists "cliente envia orcamento" on public.orcamentos;
create policy "cliente envia orcamento" on public.orcamentos
  for insert to anon, authenticated with check (status = 'novo');

drop policy if exists "so admin le orcamentos" on public.orcamentos;
create policy "so admin le orcamentos" on public.orcamentos
  for select to authenticated
  using (exists (select 1 from public.administradores a where a.user_id = auth.uid()));

drop policy if exists "so admin altera orcamentos" on public.orcamentos;
create policy "so admin altera orcamentos" on public.orcamentos
  for update to authenticated
  using (exists (select 1 from public.administradores a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.administradores a where a.user_id = auth.uid()));

drop policy if exists "so admin apaga orcamentos" on public.orcamentos;
create policy "so admin apaga orcamentos" on public.orcamentos
  for delete to authenticated
  using (exists (select 1 from public.administradores a where a.user_id = auth.uid()));

-- O site pergunta por UM código; vencidos e desativados não voltam
create or replace function public.conferir_cupom(codigo_digitado text)
  returns table (codigo text, tipo text, desconto numeric, validade date)
  language sql stable security definer set search_path = ''
as $$
  select c.codigo, c.tipo, c.desconto, c.validade from public.cupons c
  where c.codigo = upper(codigo_digitado) and not c.oculto
    and c.validade >= (now() at time zone 'America/Fortaleza')::date
$$;

revoke all on function public.conferir_cupom(text) from public;
grant execute on function public.conferir_cupom(text) to anon, authenticated;

insert into public.administradores (user_id)
  select id from auth.users
  on conflict do nothing;

-- O resultado deve ser 1
select count(*) as administradores from public.administradores;
