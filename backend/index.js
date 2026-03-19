require("dotenv").config();
const express = require("express");
const { ApolloServer } = require("apollo-server-express");
const cors = require("cors");
const typeDefs = require("./schema");
const resolvers = require("./resolvers");

async function startServer() {
    const app = express();

    app.use(cors());

    const server = new ApolloServer({
        typeDefs,
        resolvers,
        introspection: true,
    });

    await server.start();
    server.applyMiddleware({ app, path: "/graphql", cors: false });

    const PORT = process.env.PORT || 4000;

    // Health check endpoint
    app.get("/health", (_req, res) => res.send("OK"));

    app.listen(PORT, () => {
        console.log(
            `Server ready at http://localhost:${PORT}${server.graphqlPath}`,
        );

        // Self-ping toutes les 14 min pour éviter la mise en veille Render
        const url = process.env.RENDER_EXTERNAL_URL;
        if (url) {
            setInterval(
                () => {
                    fetch(`${url}/health`).catch(() => {});
                },
                14 * 60 * 1000,
            );
        }
    });
}

startServer().catch(console.error);
