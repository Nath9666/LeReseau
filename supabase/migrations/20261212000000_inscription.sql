-- =====================================================================
-- LeRéseau v2, inscription avec choix de l'école
-- À exécuter UNE SEULE FOIS dans l'éditeur SQL de Supabase,
-- APRÈS 20261211000000_durcissement.sql.
-- Aucune donnée n'est modifiée.
--
-- À l'inscription (e-mail + mot de passe ou Google), la personne choisit
-- son école dans une liste et en devient MEMBRE immédiatement (lecture).
-- Les rôles admin restent donnés par un administrateur (invitation ou
-- onglet Accès). Une invitation en attente garde la priorité.
-- =====================================================================

-- 1. Les nouvelles pages ne peuvent pas devenir des identifiants d'école.
ALTER TABLE public.schools DROP CONSTRAINT IF EXISTS schools_slug_check;
ALTER TABLE public.schools ADD CONSTRAINT schools_slug_check CHECK (
  slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  AND slug NOT IN ('connexion', 'inscription', 'mot-de-passe', 'auth', 'design', 'api', 'admin')
);

-- 2. Liste des écoles pour la liste déroulante de l'inscription.
--    Seuls le nom et l'identifiant d'URL sortent, jamais les données.
CREATE OR REPLACE FUNCTION public.list_schools_for_signup()
RETURNS TABLE (id UUID, slug TEXT, name TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id, s.slug, s.name FROM public.schools s ORDER BY s.name;
$$;

-- 3. Rejoindre une école en tant que membre (compte connecté : inscription
--    via Google, ou compte sans école depuis l'accueil).
--    Renvoie 'membre_ajoute', 'deja_membre' ou 'ecole_inconnue'.
--    Ne rétrograde jamais un admin.
CREATE OR REPLACE FUNCTION public.join_school(school_slug TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  target UUID;
  me UUID := auth.uid();
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Connexion requise.';
  END IF;
  SELECT id INTO target FROM public.schools WHERE slug = school_slug;
  IF target IS NULL THEN
    RETURN 'ecole_inconnue';
  END IF;
  INSERT INTO public.memberships (user_id, school_id, role) VALUES (me, target, 'membre')
  ON CONFLICT (user_id, school_id) DO NOTHING;
  IF FOUND THEN
    RETURN 'membre_ajoute';
  END IF;
  RETURN 'deja_membre';
END;
$$;

-- 4. Création du compte : profil, invitations converties en adhésions,
--    puis adhésion à l'école choisie à l'inscription
--    (métadonnée « ecole » envoyée par la page d'inscription).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, lower(NEW.email))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.memberships (user_id, school_id, role)
  SELECT NEW.id, i.school_id, i.role FROM public.invitations i WHERE i.email = lower(NEW.email)
  ON CONFLICT DO NOTHING;
  DELETE FROM public.invitations WHERE email = lower(NEW.email);

  INSERT INTO public.memberships (user_id, school_id, role)
  SELECT NEW.id, s.id, 'membre' FROM public.schools s
  WHERE s.slug = NEW.raw_user_meta_data ->> 'ecole'
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

-- 5. Droits d'exécution.
REVOKE EXECUTE ON FUNCTION public.list_schools_for_signup() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.join_school(TEXT)         FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user()         FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.list_schools_for_signup() TO anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.join_school(TEXT)         TO authenticated;
