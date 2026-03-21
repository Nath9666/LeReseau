const { v4: uuidv4 } = require("uuid");
const pool = require("./db");

const resolvers = {
    Query: {
        students: async () => {
            const result = await pool.query(
                `SELECT id, first_name AS "firstName", last_name AS "lastName", promo,
                        created_at AS "createdAt", archived
                 FROM students WHERE archived = FALSE ORDER BY last_name, first_name`,
            );
            return result.rows;
        },

        archivedStudents: async () => {
            const result = await pool.query(
                `SELECT id, first_name AS "firstName", last_name AS "lastName", promo,
                        created_at AS "createdAt", archived
                 FROM students WHERE archived = TRUE ORDER BY last_name, first_name`,
            );
            return result.rows;
        },

        student: async (_, { id }) => {
            const result = await pool.query(
                `SELECT id, first_name AS "firstName", last_name AS "lastName", promo,
                        created_at AS "createdAt", archived
                 FROM students WHERE id = $1`,
                [id],
            );
            return result.rows[0] || null;
        },

        relations: async () => {
            const result = await pool.query(
                "SELECT * FROM relations WHERE archived = FALSE",
            );
            return result.rows;
        },
    },

    Mutation: {
        addStudent: async (_, { firstName, lastName, promo }) => {
            const id = uuidv4();
            const trimmed = firstName.trim();
            const capitalizedFirstName =
                trimmed.charAt(0).toUpperCase() +
                trimmed.slice(1).toLowerCase();
            const upperLastName = lastName.trim().toUpperCase();
            const result = await pool.query(
                `INSERT INTO students (id, first_name, last_name, promo)
                 VALUES ($1, $2, $3, $4)
                 RETURNING id, first_name AS "firstName", last_name AS "lastName", promo,
                           created_at AS "createdAt", archived`,
                [id, capitalizedFirstName, upperLastName, promo.trim()],
            );
            return result.rows[0];
        },

        archiveStudent: async (_, { id }) => {
            // Archiver l'étudiant
            const result = await pool.query(
                `UPDATE students SET archived = TRUE WHERE id = $1
                 RETURNING id, first_name AS "firstName", last_name AS "lastName", promo,
                           created_at AS "createdAt", archived`,
                [id],
            );
            if (!result.rows[0]) throw new Error("Élève introuvable.");

            // Archiver toutes les relations où il est parrain ou filliot
            await pool.query(
                `UPDATE relations SET archived = TRUE WHERE parrain_id = $1 OR filliot_id = $1`,
                [id],
            );
            return result.rows[0];
        },

        unarchiveStudent: async (_, { id }) => {
            // Désarchiver l'étudiant
            const result = await pool.query(
                `UPDATE students SET archived = FALSE WHERE id = $1
                 RETURNING id, first_name AS "firstName", last_name AS "lastName", promo,
                           created_at AS "createdAt", archived`,
                [id],
            );
            if (!result.rows[0]) throw new Error("Élève introuvable.");

            // Désarchiver toutes les relations où il est parrain ou filliot
            await pool.query(
                `UPDATE relations SET archived = FALSE WHERE (parrain_id = $1 OR filliot_id = $1) AND archived = TRUE`,
                [id],
            );
            return result.rows[0];
        },

        deleteStudent: async (_, { id }) => {
            const result = await pool.query(
                "DELETE FROM students WHERE id = $1",
                [id],
            );
            return result.rowCount > 0;
        },

        addRelation: async (_, { parrainId, filliotId }) => {
            if (parrainId === filliotId) {
                throw new Error(
                    "Un élève ne peut pas être son propre parrain.",
                );
            }

            const existing = await pool.query(
                "SELECT id FROM relations WHERE parrain_id = $1 AND filliot_id = $2",
                [parrainId, filliotId],
            );
            if (existing.rows.length > 0) {
                throw new Error("Cette relation existe déjà.");
            }

            const id = uuidv4();
            const result = await pool.query(
                "INSERT INTO relations (id, parrain_id, filliot_id) VALUES ($1, $2, $3) RETURNING *",
                [id, parrainId, filliotId],
            );
            return result.rows[0];
        },

        deleteRelation: async (_, { id }) => {
            const result = await pool.query(
                "DELETE FROM relations WHERE id = $1",
                [id],
            );
            return result.rowCount > 0;
        },
    },

    Student: {
        parrains: async (parent) => {
            const result = await pool.query(
                `SELECT s.id, s.first_name AS "firstName", s.last_name AS "lastName", s.promo,
                        s.created_at AS "createdAt", s.archived
                 FROM students s
                 JOIN relations r ON r.parrain_id = s.id
                 WHERE r.filliot_id = $1
                 ORDER BY s.first_name, s.last_name`,
                [parent.id],
            );
            return result.rows;
        },

        filliots: async (parent) => {
            const result = await pool.query(
                `SELECT s.id, s.first_name AS "firstName", s.last_name AS "lastName", s.promo,
                        s.created_at AS "createdAt", s.archived
                 FROM students s
                 JOIN relations r ON r.filliot_id = s.id
                 WHERE r.parrain_id = $1
                 ORDER BY s.first_name, s.last_name`,
                [parent.id],
            );
            return result.rows;
        },

        parrainsRelations: async (parent) => {
            const result = await pool.query(
                `SELECT id, parrain_id, filliot_id, archived
                 FROM relations
                 WHERE filliot_id = $1`,
                [parent.id],
            );
            return result.rows;
        },

        filliotsRelations: async (parent) => {
            const result = await pool.query(
                `SELECT id, parrain_id, filliot_id, archived
                 FROM relations
                 WHERE parrain_id = $1`,
                [parent.id],
            );
            return result.rows;
        },
    },

    Relation: {
        parrain: async (parent) => {
            const result = await pool.query(
                `SELECT id, first_name AS "firstName", last_name AS "lastName", promo,
                        created_at AS "createdAt", archived
                 FROM students WHERE id = $1`,
                [parent.parrain_id],
            );
            return result.rows[0];
        },

        filliot: async (parent) => {
            const result = await pool.query(
                `SELECT id, first_name AS "firstName", last_name AS "lastName", promo,
                        created_at AS "createdAt", archived
                 FROM students WHERE id = $1`,
                [parent.filliot_id],
            );
            return result.rows[0];
        },

        archived: (parent) => parent.archived,
    },
};

module.exports = resolvers;
