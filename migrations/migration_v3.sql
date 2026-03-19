-- ==============================================
-- LeRéseau — Migration v3
-- À exécuter UNE SEULE FOIS dans Supabase
-- Ajoute : date de création + statut d'archive
--
-- DONNÉES DE PRODUCTION : les colonnes sont
-- ajoutées avec des valeurs par défaut, aucune
-- donnée existante n'est modifiée ni supprimée.
-- ==============================================

-- 1. Date d'enregistrement
--    Les lignes existantes reçoivent l'heure actuelle (NOW()).
ALTER TABLE students
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 2. Statut d'archive
--    FALSE = actif (visible sur le graphe)
--    TRUE  = archivé (masqué du graphe, conservé en base)
ALTER TABLE students
    ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;
