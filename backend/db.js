const { Pool } = require("pg");
const dns = require("dns");
require("dotenv").config();

// Forcer IPv4 pour éviter les problèmes de connectivité IPv6
dns.setDefaultResultOrder("ipv4first");

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false,
    },
});

pool.on("error", (err) => {
    console.error("Erreur inattendue sur le pool PostgreSQL", err);
});

module.exports = pool;
