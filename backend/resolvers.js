const { v4: uuidv4 } = require("uuid");
const pool = require("./db");

const resolvers = {
    Query: {
        students: async () => {
            const result = await pool.query(
                `SELECT id, first_name AS "firstName", last_name AS "lastName", promo
                 FROM students ORDER BY last_name, first_name`,
            );
            return result.rows;
        },

        student: async (_, { id }) => {
            const result = await pool.query(
                `SELECT id, first_name AS "firstName", last_name AS "lastName", promo
                 FROM students WHERE id = $1`,
                [id],
            );
            return result.rows[0] || null;
        },

        relations: async () => {
            const result = await pool.query("SELECT * FROM relations");
            return result.rows;
        },
    },

    Mutation: {
        addStudent: async (_, { firstName, lastName, promo }) => {
            const id = uuidv4();
            const upperLastName = lastName.trim().toUpperCase();
            const result = await pool.query(
                `INSERT INTO students (id, first_name, last_name, promo)
                 VALUES ($1, $2, $3, $4)
                 RETURNING id, first_name AS "firstName", last_name AS "lastName", promo`,
                [id, firstName.trim(), upperLastName, promo.trim()],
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
                `SELECT s.id, s.first_name AS "firstName", s.last_name AS "lastName", s.promo
                 FROM students s
                 JOIN relations r ON r.parrain_id = s.id
                 WHERE r.filliot_id = $1
                 ORDER BY s.last_name, s.first_name`,
                [parent.id],
            );
            return result.rows;
        },

        filliots: async (parent) => {
            const result = await pool.query(
                `SELECT s.id, s.first_name AS "firstName", s.last_name AS "lastName", s.promo
                 FROM students s
                 JOIN relations r ON r.filliot_id = s.id
                 WHERE r.parrain_id = $1
                 ORDER BY s.last_name, s.first_name`,
                [parent.id],
            );
            return result.rows;
        },
    },

    Relation: {
        parrain: async (parent) => {
            const result = await pool.query(
                "SELECT * FROM students WHERE id = $1",
                [parent.parrain_id],
            );
            return result.rows[0];
        },

        filliot: async (parent) => {
            const result = await pool.query(
                "SELECT * FROM students WHERE id = $1",
                [parent.filliot_id],
            );
            return result.rows[0];
        },
    },
};

module.exports = resolvers;
