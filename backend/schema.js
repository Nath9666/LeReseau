const { gql } = require("apollo-server-express");

const typeDefs = gql`
    type Student {
        id: ID!
        firstName: String!
        lastName: String!
        promo: String!
        parrains: [Student!]!
        filliots: [Student!]!
    }

    type Relation {
        id: ID!
        parrain: Student!
        filliot: Student!
    }

    type Query {
        students: [Student!]!
        student(id: ID!): Student
        relations: [Relation!]!
    }

    type Mutation {
        addStudent(
            firstName: String!
            lastName: String!
            promo: String!
        ): Student!
        deleteStudent(id: ID!): Boolean!
        addRelation(parrainId: ID!, filliotId: ID!): Relation!
        deleteRelation(id: ID!): Boolean!
    }
`;

module.exports = typeDefs;
