-- ==============================================
-- LeRéseau — Script d'initialisation Supabase
-- À exécuter dans l'éditeur SQL de Supabase
-- ==============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table des élèves
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  promo TEXT NOT NULL
);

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
