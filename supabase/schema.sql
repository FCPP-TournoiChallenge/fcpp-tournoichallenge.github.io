-- © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE).
-- =====================================================================
--  FCPP Tournoi Challenge (FC Pays de Palluau) : base de données Supabase
--  À coller dans Supabase > SQL Editor > New query, puis « Run ».
--  Le script peut être relancé : il ne supprime aucune donnée.
-- =====================================================================

-- ---------- Organisateurs : comptes autorisés à gérer les tournois ----------
-- Un compte est créé dans Authentication > Users, puis ajouté ici (voir la fin du script).
create table if not exists public.organisateurs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nom text,
  cree_le timestamptz not null default now()
);
alter table public.organisateurs enable row level security;

create or replace function public.est_organisateur() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organisateurs where user_id = auth.uid());
$$;

drop policy if exists "organisateur se voit" on public.organisateurs;
create policy "organisateur se voit" on public.organisateurs for select using (user_id = auth.uid());

-- Rôles : « admin » crée et supprime les comptes organisateurs depuis le site (fonction Edge « organisateurs »).
-- identifiant : nom de connexion choisi par l'admin (le compte Supabase reçoit l'adresse technique identifiant@fcpp.invalid).
alter table public.organisateurs add column if not exists identifiant text unique;
alter table public.organisateurs add column if not exists role text not null default 'organisateur';
do $$ begin
  alter table public.organisateurs add constraint organisateurs_role_ck check (role in ('admin', 'organisateur'));
exception when duplicate_object then null; end $$;

create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organisateurs where user_id = auth.uid() and role = 'admin');
$$;
drop policy if exists "admin voit les organisateurs" on public.organisateurs;
create policy "admin voit les organisateurs" on public.organisateurs for select using (public.est_admin());

-- ---------- Réglages du club organisateur (une seule ligne) ----------
create table if not exists public.reglages (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  maj timestamptz not null default now()
);
alter table public.reglages enable row level security;
insert into public.reglages (id, data) values (1, '{"nom":"FC Pays de Palluau","evenement":"FCPP Tournoi Challenge","sigle":"FCPP","logo":"assets/logo.png"}')
  on conflict (id) do nothing;
drop policy if exists "reglages lecture" on public.reglages;
create policy "reglages lecture" on public.reglages for select using (true);
drop policy if exists "reglages ecriture" on public.reglages;
create policy "reglages ecriture" on public.reglages for update using (public.est_organisateur()) with check (public.est_organisateur());

-- ---------- Tournois (paramètres, poules, matchs et scores dans data) ----------
create table if not exists public.tournois (
  id text primary key,
  data jsonb not null,
  version int not null default 1,
  maj timestamptz not null default now()
);
alter table public.tournois enable row level security;
drop policy if exists "tournois lecture" on public.tournois;
create policy "tournois lecture" on public.tournois for select using (true);
drop policy if exists "tournois gestion" on public.tournois;
create policy "tournois gestion" on public.tournois for all using (public.est_organisateur()) with check (public.est_organisateur());

-- ---------- Équipes : partie publique (sans joueurs ni coordonnées) ----------
create table if not exists public.equipes (
  id text primary key,
  tournoi_id text not null references public.tournois(id) on delete cascade,
  club text not null check (char_length(club) between 1 and 80),
  logo text check (logo is null or char_length(logo) < 120000),
  departement text, commune text, division text,
  statut text not null default 'attente' check (statut in ('attente', 'acceptee', 'refusee')),
  cree_le timestamptz not null default now()
);
alter table public.equipes enable row level security;
drop policy if exists "equipes lecture" on public.equipes;
create policy "equipes lecture" on public.equipes for select using (true);
drop policy if exists "equipes gestion" on public.equipes;
create policy "equipes gestion" on public.equipes for all using (public.est_organisateur()) with check (public.est_organisateur());

-- ---------- Équipes : partie privée (responsable, joueurs, message) ----------
-- Lisible uniquement par les organisateurs. Les clubs n'y écrivent que par la fonction inscrire().
create table if not exists public.equipes_prive (
  id text primary key references public.equipes(id) on delete cascade,
  responsable jsonb not null default '{}'::jsonb,
  joueurs jsonb not null default '[]'::jsonb,
  message text
);
alter table public.equipes_prive enable row level security;
drop policy if exists "prive organisateurs" on public.equipes_prive;
create policy "prive organisateurs" on public.equipes_prive for all using (public.est_organisateur()) with check (public.est_organisateur());

-- ---------- Inscription d'un club (appelée par le formulaire public) ----------
-- Vérifie que le tournoi est ouvert, la limite par club, le nombre de joueurs, puis enregistre « en attente ».
create or replace function public.inscrire(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  t jsonb; nb int; id_e text; club_e text; nbj int; mini int; maxi int; par_club int;
begin
  select data into t from tournois where id = p->>'tournoi';
  if t is null then raise exception 'Tournoi introuvable'; end if;
  if coalesce((t->>'inscriptionsOuvertes')::boolean, false) = false then raise exception 'Les inscriptions sont fermées'; end if;
  if jsonb_array_length(coalesce(t->'poules', '[]'::jsonb)) > 0 then raise exception 'Le tirage au sort est déjà fait'; end if;
  if coalesce(t->>'dateLimite', '') <> '' and (t->>'dateLimite')::date < current_date then raise exception 'La date limite est passée'; end if;
  club_e := btrim(coalesce(p->>'club', ''));
  if club_e = '' then raise exception 'Nom du club manquant'; end if;
  nbj := jsonb_array_length(coalesce(p->'joueurs', '[]'::jsonb));
  mini := coalesce((t->>'minJoueurs')::int, 1); maxi := coalesce((t->>'maxJoueurs')::int, 40);
  if nbj < mini or nbj > maxi then raise exception 'Nombre de joueurs : entre % et %', mini, maxi; end if;
  par_club := coalesce((t->>'maxParClub')::int, 1);
  select count(*) into nb from equipes where tournoi_id = p->>'tournoi' and statut <> 'refusee'
    and lower(regexp_replace(club, '\s+\d+$', '')) = lower(regexp_replace(club_e, '\s+\d+$', ''));
  if nb >= par_club then raise exception 'Ce club a déjà % équipe(s) inscrite(s)', nb; end if;
  -- anti-abus : au plus 200 inscriptions par tournoi
  select count(*) into nb from equipes where tournoi_id = p->>'tournoi';
  if nb >= 200 then raise exception 'Trop d''inscriptions pour ce tournoi'; end if;
  id_e := coalesce(nullif(p->>'id', ''), 'e' || replace(gen_random_uuid()::text, '-', ''));
  insert into equipes (id, tournoi_id, club, logo, departement, commune, division, statut)
    values (id_e, p->>'tournoi', left(p->>'club', 80), nullif(p->>'logo', ''), p->>'departement', p->>'commune', p->>'division', 'attente');
  insert into equipes_prive (id, responsable, joueurs, message)
    values (id_e, coalesce(p->'responsable', '{}'::jsonb), coalesce(p->'joueurs', '[]'::jsonb), left(p->>'message', 2000));
  return id_e;
end $$;
revoke all on function public.inscrire(jsonb) from public;
grant execute on function public.inscrire(jsonb) to anon, authenticated;

-- ---------- Saisie d'un score : modifie un seul match, sans écraser les autres ----------
-- (deux organisateurs peuvent saisir en même temps sur deux terrains)
create or replace function public.saisir_match(p_tournoi text, p_match text, p_valeurs jsonb) returns int
language plpgsql security invoker set search_path = public as $$
declare idx int; v int;
begin
  if not public.est_organisateur() then raise exception 'Réservé aux organisateurs'; end if;
  select e.i - 1 into idx from tournois t, jsonb_array_elements(t.data->'matchs') with ordinality as e(m, i)
    where t.id = p_tournoi and e.m->>'id' = p_match;
  if idx is null then raise exception 'Match introuvable'; end if;
  update tournois set data = jsonb_set(data, array['matchs', idx::text], (data->'matchs'->idx) || p_valeurs),
    version = version + 1, maj = now() where id = p_tournoi returning version into v;
  return v;
end $$;
grant execute on function public.saisir_match(text, text, jsonb) to authenticated;

-- ---------- Droits d'accès par l'API ----------
-- Les projets récents n'ouvrent plus les nouvelles tables à l'API : on donne les droits explicitement.
-- Les règles RLS ci-dessus restent le vrai filtre (ex. : seul un organisateur modifie un tournoi).
grant usage on schema public to anon, authenticated;
grant select on public.reglages, public.tournois, public.equipes to anon, authenticated;
grant select on public.organisateurs to authenticated;
grant update on public.reglages to authenticated;
grant select, insert, update, delete on public.tournois, public.equipes, public.equipes_prive to authenticated;
grant execute on function public.est_organisateur() to anon, authenticated;
grant execute on function public.est_admin() to authenticated;
-- La fonction Edge « organisateurs » utilise la clé secrète (rôle service_role) : il lui faut aussi des droits.
grant select, insert, update, delete on public.organisateurs, public.reglages, public.tournois, public.equipes, public.equipes_prive to service_role;
-- Aucune écriture directe dans organisateurs depuis le site : seule la fonction Edge (clé secrète, côté serveur) le fait.

-- ---------- Temps réel : les pages publiques se mettent à jour toutes seules ----------
do $$ begin
  begin alter publication supabase_realtime add table public.tournois; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.equipes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.reglages; exception when duplicate_object then null; end;
end $$;

-- =====================================================================
--  Premier administrateur (une seule fois) : créer son compte dans
--  Authentication > Users > Add user (cocher Auto Confirm User), puis :
-- =====================================================================
-- insert into public.organisateurs (user_id, nom, role)
--   select id, 'Prénom Nom', 'admin' from auth.users where email = 'adresse@exemple.fr'
--   on conflict (user_id) do update set role = 'admin';
-- Les autres organisateurs se créent ensuite depuis le site : Organisation > Organisateurs.
