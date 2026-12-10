-- =====================================================================
-- LeRéseau v2, administration : invitations et gestion des membres
-- À exécuter UNE SEULE FOIS dans l'éditeur SQL de Supabase,
-- APRÈS 20261209100000_multi_ecoles.sql.
-- =====================================================================

-- 1. Invitations en attente : une adresse e-mail invitée dans une école
--    devient membre automatiquement à sa première connexion.
CREATE TABLE IF NOT EXISTS public.invitations (
  school_id  UUID        NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  email      TEXT        NOT NULL CHECK (email = lower(email)),
  role       TEXT        NOT NULL DEFAULT 'membre' CHECK (role IN ('membre', 'admin')),
  invited_by UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (school_id, email)
);

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "invitations_admin" ON public.invitations;
CREATE POLICY "invitations_admin" ON public.invitations FOR ALL TO authenticated
  USING ((SELECT public.is_school_admin(school_id))) WITH CHECK ((SELECT public.is_school_admin(school_id)));

-- 2. Les admins d'une école voient l'e-mail des membres de leur école.
DROP POLICY IF EXISTS "profiles_read_school_admin" ON public.profiles;
CREATE POLICY "profiles_read_school_admin" ON public.profiles FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.memberships m
    WHERE m.user_id = profiles.id AND (SELECT public.is_school_admin(m.school_id))
  ));

-- 3. Première connexion : création du profil + invitations converties en adhésions.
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

  RETURN NEW;
END;
$$;

-- 4. Inviter quelqu'un : ajout direct s'il a déjà un compte, sinon invitation.
--    Renvoie 'membre_ajoute' ou 'invitation_creee'.
CREATE OR REPLACE FUNCTION public.invite_member(target_school UUID, target_email TEXT, target_role TEXT DEFAULT 'membre')
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  normalized TEXT := lower(trim(target_email));
  existing UUID;
BEGIN
  IF NOT public.is_school_admin(target_school) THEN
    RAISE EXCEPTION 'Réservé aux administrateurs de l''école.';
  END IF;
  IF target_role NOT IN ('membre', 'admin') THEN
    RAISE EXCEPTION 'Rôle inconnu.';
  END IF;

  SELECT id INTO existing FROM public.profiles WHERE email = normalized;
  IF existing IS NOT NULL THEN
    INSERT INTO public.memberships (user_id, school_id, role)
    VALUES (existing, target_school, target_role)
    ON CONFLICT (user_id, school_id) DO UPDATE SET role = EXCLUDED.role;
    RETURN 'membre_ajoute';
  END IF;

  INSERT INTO public.invitations (school_id, email, role, invited_by)
  VALUES (target_school, normalized, target_role, auth.uid())
  ON CONFLICT (school_id, email) DO UPDATE SET role = EXCLUDED.role;
  RETURN 'invitation_creee';
END;
$$;

-- 5. Une école garde toujours au moins un administrateur.
CREATE OR REPLACE FUNCTION public.keep_one_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  school UUID := COALESCE(OLD.school_id, NEW.school_id);
BEGIN
  -- Les opérations faites hors application (tableau de bord, suppression
  -- d'une école ou d'un compte) ne sont pas bloquées.
  IF auth.uid() IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;
  IF OLD.role = 'admin' AND (TG_OP = 'DELETE' OR NEW.role <> 'admin') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.memberships
      WHERE school_id = school AND role = 'admin' AND user_id <> OLD.user_id
    ) THEN
      RAISE EXCEPTION 'L''école doit garder au moins un administrateur.';
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS memberships_keep_admin ON public.memberships;
CREATE TRIGGER memberships_keep_admin
  BEFORE UPDATE OR DELETE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.keep_one_admin();
