-- =====================================================================
-- LeRéseau v2, multi-écoles
-- À exécuter UNE SEULE FOIS dans l'éditeur SQL de Supabase,
-- APRÈS 20261209000000_auth_roles_rls.sql.
--
-- Crée une école par défaut et y rattache toutes les données existantes.
-- Aucune donnée n'est supprimée. Modifie le nom et l'identifiant
-- d'URL de ton école à l'étape 2 avant d'exécuter.
--
-- L'ancien backend Express continue de fonctionner : les nouvelles
-- colonnes school_id ont pour valeur par défaut l'école par défaut.
-- =====================================================================

-- 1. Écoles
CREATE TABLE IF NOT EXISTS public.schools (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug       TEXT        NOT NULL UNIQUE
             CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND slug NOT IN ('connexion', 'auth', 'design', 'api', 'admin')),
  name       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. École par défaut (À PERSONNALISER : identifiant d'URL et nom)
INSERT INTO public.schools (slug, name)
VALUES ('mon-ecole', 'Mon école')
ON CONFLICT (slug) DO NOTHING;

-- 3. Adhésions : un compte peut appartenir à plusieurs écoles,
--    avec un rôle propre à chacune.
CREATE TABLE IF NOT EXISTS public.memberships (
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id  UUID        NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  role       TEXT        NOT NULL DEFAULT 'membre' CHECK (role IN ('membre', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, school_id)
);
CREATE INDEX IF NOT EXISTS idx_memberships_school ON public.memberships(school_id);

-- 4. Rattacher élèves et relations à une école
ALTER TABLE public.students  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;
ALTER TABLE public.relations ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;

DO $$
DECLARE
  default_school UUID;
BEGIN
  SELECT id INTO default_school FROM public.schools ORDER BY created_at LIMIT 1;

  UPDATE public.students  SET school_id = default_school WHERE school_id IS NULL;
  UPDATE public.relations SET school_id = default_school WHERE school_id IS NULL;

  -- Valeur par défaut pour l'ancien backend, qui ne connaît pas les écoles.
  EXECUTE format('ALTER TABLE public.students  ALTER COLUMN school_id SET DEFAULT %L', default_school);
  EXECUTE format('ALTER TABLE public.relations ALTER COLUMN school_id SET DEFAULT %L', default_school);

  -- Les membres et admins actuels deviennent membres et admins de cette école.
  INSERT INTO public.memberships (user_id, school_id, role)
  SELECT id, default_school, role FROM public.profiles
  ON CONFLICT DO NOTHING;
END $$;

ALTER TABLE public.students  ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.relations ALTER COLUMN school_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_students_school  ON public.students(school_id);
CREATE INDEX IF NOT EXISTS idx_relations_school ON public.relations(school_id);

-- 5. Un lien de parrainage relie deux élèves de la même école.
CREATE OR REPLACE FUNCTION public.check_relation_school()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (SELECT school_id FROM public.students WHERE id = NEW.parrain_id) IS DISTINCT FROM NEW.school_id
     OR (SELECT school_id FROM public.students WHERE id = NEW.filliot_id) IS DISTINCT FROM NEW.school_id THEN
    RAISE EXCEPTION 'Le parrain et le filleul doivent appartenir à l''école de la relation.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS relations_same_school ON public.relations;
CREATE TRIGGER relations_same_school
  BEFORE INSERT OR UPDATE ON public.relations
  FOR EACH ROW EXECUTE FUNCTION public.check_relation_school();

-- 6. Fonctions d'accès
CREATE OR REPLACE FUNCTION public.is_member(target UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships WHERE user_id = (SELECT auth.uid()) AND school_id = target
  );
$$;

CREATE OR REPLACE FUNCTION public.is_school_admin(target UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE user_id = (SELECT auth.uid()) AND school_id = target AND role = 'admin'
  );
$$;

-- 7. RLS : chaque école ne voit que ses données.
ALTER TABLE public.schools     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "schools_read"  ON public.schools;
DROP POLICY IF EXISTS "schools_admin" ON public.schools;
CREATE POLICY "schools_read"  ON public.schools FOR SELECT TO authenticated USING ((SELECT public.is_member(id)));
CREATE POLICY "schools_admin" ON public.schools FOR UPDATE TO authenticated
  USING ((SELECT public.is_school_admin(id))) WITH CHECK ((SELECT public.is_school_admin(id)));

DROP POLICY IF EXISTS "memberships_read"  ON public.memberships;
DROP POLICY IF EXISTS "memberships_admin" ON public.memberships;
CREATE POLICY "memberships_read" ON public.memberships FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_school_admin(school_id)));
CREATE POLICY "memberships_admin" ON public.memberships FOR ALL TO authenticated
  USING ((SELECT public.is_school_admin(school_id))) WITH CHECK ((SELECT public.is_school_admin(school_id)));

DROP POLICY IF EXISTS "students_read"  ON public.students;
DROP POLICY IF EXISTS "students_write" ON public.students;
CREATE POLICY "students_read"  ON public.students FOR SELECT TO authenticated USING ((SELECT public.is_member(school_id)));
CREATE POLICY "students_write" ON public.students FOR ALL TO authenticated
  USING ((SELECT public.is_school_admin(school_id))) WITH CHECK ((SELECT public.is_school_admin(school_id)));

DROP POLICY IF EXISTS "relations_read"  ON public.relations;
DROP POLICY IF EXISTS "relations_write" ON public.relations;
CREATE POLICY "relations_read"  ON public.relations FOR SELECT TO authenticated USING ((SELECT public.is_member(school_id)));
CREATE POLICY "relations_write" ON public.relations FOR ALL TO authenticated
  USING ((SELECT public.is_school_admin(school_id))) WITH CHECK ((SELECT public.is_school_admin(school_id)));

-- 8. Le rôle global de profiles n'est plus utilisé par l'application :
--    les droits passent par memberships.role, école par école.

-- Pour ajouter un membre ou un admin à une école :
-- INSERT INTO public.memberships (user_id, school_id, role)
-- SELECT p.id, s.id, 'admin' FROM public.profiles p, public.schools s
-- WHERE p.email = 'ton.email@exemple.fr' AND s.slug = 'mon-ecole';
