-- Pasta dos PDFs de orçamento. Cole no SQL Editor do Supabase e clique em Run.
-- Pode rodar de novo sem perder nada. Precisa do tabelas.sql já executado.

-- "public": quem tiver o link (nome aleatório) abre o PDF. Só aceita PDF de até 1 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('orcamentos', 'orcamentos', true, 1048576, array['application/pdf'])
  on conflict (id) do update
    set public = true, file_size_limit = 1048576, allowed_mime_types = array['application/pdf'];

-- O cliente só envia arquivo novo: não lista, não troca e não apaga
drop policy if exists "cliente envia pdf" on storage.objects;
create policy "cliente envia pdf" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'orcamentos' and name ~ '^[a-f0-9-]{36}\.pdf$');

drop policy if exists "so admin ve pdf" on storage.objects;
create policy "so admin ve pdf" on storage.objects
  for select to authenticated
  using (bucket_id = 'orcamentos' and exists (select 1 from public.administradores a where a.user_id = auth.uid()));

drop policy if exists "so admin apaga pdf" on storage.objects;
create policy "so admin apaga pdf" on storage.objects
  for delete to authenticated
  using (bucket_id = 'orcamentos' and exists (select 1 from public.administradores a where a.user_id = auth.uid()));

-- O resultado deve ser uma linha: orcamentos | true
select id, public from storage.buckets where id = 'orcamentos';
