const { gql } = require("apollo-server-express");

const typeDefs = gql`
    type Student {
        id: ID!
        firstName: String!
        lastName: String!
        promo: String!
        createdAt: String
        archived: Boolean!
        parrains: [Student!]!
        filliots: [Student!]!
        parrainsRelations: [Relation!]!
        filliotsRelations: [Relation!]!
    }

    type Relation {
        id: ID!
        parrain: Student!
        filliot: Student!
        archived: Boolean!
    }

    type Query {
        students: [Student!]!
        archivedStudents: [Student!]!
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
        archiveStudent(id: ID!): Student!
        unarchiveStudent(id: ID!): Student!
    }
`;

module.exports = typeDefs;
