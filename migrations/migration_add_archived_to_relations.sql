-- ==============================================
-- Migration : Ajout du champ archived sur relations
-- ==============================================
ALTER TABLE relations ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;

-- Archiver toutes les relations d'un étudiant archivé (exemple d'usage)
-- UPDATE relations SET archived = TRUE WHERE parrain_id = '<student_id>' OR filliot_id = '<student_id>';

-- Pour restaurer les relations lors de la désarchivage
-- UPDATE relations SET archived = FALSE WHERE (parrain_id = '<student_id>' OR filliot_id = '<student_id>') AND archived = TRUE;
