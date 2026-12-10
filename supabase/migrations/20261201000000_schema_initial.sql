-- =====================================================================
-- LeRéseau, schéma de base (élèves et liens de parrainage)
-- Pour une NOUVELLE base uniquement : à exécuter avant les autres scripts.
--
-- Sur la base existante, ces tables ont été créées par l'ancienne
-- application (setup.sql et ses migrations, retirés du dépôt) : le script
-- ne change rien, grâce aux IF NOT EXISTS.
-- =====================================================================

-- uuid_generate_v4() sert aussi dans les scripts suivants.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Élèves
CREATE TABLE IF NOT EXISTS public.students (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT        NOT NULL,
  last_name  TEXT        NOT NULL,
  promo      TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived   BOOLEAN     NOT NULL DEFAULT FALSE
);

-- Liens parrain → filleul (la colonne garde son nom historique « filliot_id »)
CREATE TABLE IF NOT EXISTS public.relations (
  id         UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  parrain_id UUID    NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  filliot_id UUID    NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  archived   BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT unique_relation UNIQUE (parrain_id, filliot_id),
  CONSTRAINT no_self_relation CHECK (parrain_id <> filliot_id)
);

CREATE INDEX IF NOT EXISTS idx_relations_parrain ON public.relations(parrain_id);
CREATE INDEX IF NOT EXISTS idx_relations_filliot ON public.relations(filliot_id);
