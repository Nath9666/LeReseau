-- =====================================================================
-- LeRéseau v2, durcissement après l'audit de sécurité
-- À exécuter UNE SEULE FOIS dans l'éditeur SQL de Supabase,
-- APRÈS 20261210000000_admin_invitations.sql.
-- Aucune donnée n'est modifiée.
-- =====================================================================

-- 1. Le rôle global profiles.role (avant le multi-écoles) donnait encore
--    à ses admins la lecture de TOUS les profils (e-mails de toutes les
--    écoles) et le droit de les modifier. L'application ne s'en sert plus :
--    les droits passent par memberships, école par école.
DROP POLICY IF EXISTS "profiles_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_read"  ON public.profiles;
CREATE POLICY "profiles_read" ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));
-- Les admins d'une école gardent la lecture des e-mails de leurs membres
-- (politique « profiles_read_school_admin »).

-- 2. Les fonctions SECURITY DEFINER ne sont appelables que par les
--    comptes connectés (et jamais directement pour le trigger).
REVOKE EXECUTE ON FUNCTION public.is_admin()                    FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_member(UUID)               FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_school_admin(UUID)         FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.invite_member(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.is_member(UUID)               TO authenticated;
GRANT  EXECUTE ON FUNCTION public.is_school_admin(UUID)         TO authenticated;
GRANT  EXECUTE ON FUNCTION public.invite_member(UUID, TEXT, TEXT) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user()             FROM PUBLIC, anon, authenticated;
