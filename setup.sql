-- ==============================================
-- LeRéseau — Script d'initialisation Supabase
-- À exécuter dans l'éditeur SQL de Supabase
-- ==============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table des élèves
CREATE TABLE IF NOT EXISTS students (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name TEXT        NOT NULL,
  last_name  TEXT        NOT NULL,
  promo      TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived   BOOLEAN     NOT NULL DEFAULT FALSE
);

-- -------------------------------------------------------
-- Migration depuis l'ancienne colonne 'name' (si existante)
-- À exécuter une seule fois sur une base déjà en production
-- -------------------------------------------------------
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS first_name TEXT NOT NULL DEFAULT '';
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS last_name  TEXT NOT NULL DEFAULT '';
-- UPDATE students
--   SET first_name = split_part(name, ' ', 1),
--       last_name  = UPPER(split_part(name, ' ', 2))
--   WHERE first_name = '';
-- ALTER TABLE students DROP COLUMN IF EXISTS name;

-- Table des relations parrain / filliot
CREATE TABLE IF NOT EXISTS relations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parrain_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  filliot_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT unique_relation UNIQUE (parrain_id, filliot_id),
  CONSTRAINT no_self_relation CHECK (parrain_id <> filliot_id)
);

-- Index pour accélérer les requêtes de relations
CREATE INDEX IF NOT EXISTS idx_relations_parrain ON relations(parrain_id);
CREATE INDEX IF NOT EXISTS idx_relations_filliot ON relations(filliot_id);
