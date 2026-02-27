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
    app.listen(PORT, () => {
        console.log(
            `Server ready at http://localhost:${PORT}${server.graphqlPath}`,
        );
    });
}

startServer().catch(console.error);
