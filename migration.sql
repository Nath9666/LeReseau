-- ==============================================
-- LeRéseau — Migration v1 → v2
-- À exécuter UNE SEULE FOIS dans Supabase
-- Convertit la colonne 'name' en 'first_name' + 'last_name'
-- Aucune donnée existante ne sera perdue.
-- ==============================================

-- 1. Ajouter les deux nouvelles colonnes (temporairement nullable)
ALTER TABLE students ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS last_name  TEXT;

-- 2. Remplir à partir de l'ancienne colonne 'name'
UPDATE students
  SET first_name = split_part(name, ' ', 1),
      last_name  = UPPER(split_part(name, ' ', 2))
  WHERE first_name IS NULL;

-- 3. Passer les colonnes en NOT NULL maintenant qu'elles sont remplies
ALTER TABLE students ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE students ALTER COLUMN last_name  SET NOT NULL;

-- 4. Supprimer l'ancienne colonne (data déjà migrée ci-dessus)
ALTER TABLE students DROP COLUMN IF EXISTS name;
