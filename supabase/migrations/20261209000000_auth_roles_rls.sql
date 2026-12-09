-- =====================================================================
-- LeRéseau v2, authentification, rôles et sécurité (RLS)
-- À exécuter UNE SEULE FOIS dans l'éditeur SQL de Supabase.
--
-- Aucune donnée existante n'est modifiée ni supprimée.
-- L'ancien backend Express se connecte avec le rôle « postgres » via
-- DATABASE_URL : il contourne la RLS et continue donc de fonctionner
-- pendant la transition.
-- =====================================================================

-- 1. Profils : un par compte Supabase Auth, avec un rôle.
CREATE TABLE IF NOT EXISTS public.profiles (
  id         UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT,
  role       TEXT        NOT NULL DEFAULT 'membre' CHECK (role IN ('membre', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Crée automatiquement le profil à la première connexion.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email) VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Est-ce que l'utilisateur courant est administrateur ?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'
  );
$$;

-- 3. Row Level Security
ALTER TABLE public.students  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles  ENABLE ROW LEVEL SECURITY;

-- Élèves et relations : lecture pour tout membre connecté,
-- écriture réservée aux administrateurs.
DROP POLICY IF EXISTS "students_read"  ON public.students;
DROP POLICY IF EXISTS "students_write" ON public.students;
CREATE POLICY "students_read"  ON public.students  FOR SELECT TO authenticated USING (true);
CREATE POLICY "students_write" ON public.students  FOR ALL    TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "relations_read"  ON public.relations;
DROP POLICY IF EXISTS "relations_write" ON public.relations;
CREATE POLICY "relations_read"  ON public.relations FOR SELECT TO authenticated USING (true);
CREATE POLICY "relations_write" ON public.relations FOR ALL    TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));

-- Profils : chacun voit le sien, les admins voient et modifient tout.
DROP POLICY IF EXISTS "profiles_read"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin" ON public.profiles;
CREATE POLICY "profiles_read"  ON public.profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_admin()));
CREATE POLICY "profiles_admin" ON public.profiles FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));

-- 4. Index utiles aux nouvelles vues
CREATE INDEX IF NOT EXISTS idx_students_archived ON public.students(archived);
CREATE INDEX IF NOT EXISTS idx_relations_archived ON public.relations(archived);

-- 5. Premier administrateur : à lancer après ta première connexion.
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'ton.email@exemple.fr';
