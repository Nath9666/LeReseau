import { gql } from "@apollo/client";

export const ADD_STUDENT = gql`
    mutation AddStudent(
        $firstName: String!
        $lastName: String!
        $promo: String!
    ) {
        addStudent(firstName: $firstName, lastName: $lastName, promo: $promo) {
            id
            firstName
            lastName
            promo
        }
    }
`;

export const DELETE_STUDENT = gql`
    mutation DeleteStudent($id: ID!) {
        deleteStudent(id: $id)
    }
`;

export const ADD_RELATION = gql`
    mutation AddRelation($parrainId: ID!, $filliotId: ID!) {
        addRelation(parrainId: $parrainId, filliotId: $filliotId) {
            id
            parrain {
                id
            }
            filliot {
                id
            }
        }
    }
`;

export const DELETE_RELATION = gql`
    mutation DeleteRelation($id: ID!) {
        deleteRelation(id: $id)
    }
`;

export const ARCHIVE_STUDENT = gql`
    mutation ArchiveStudent($id: ID!) {
        archiveStudent(id: $id) {
            id
            archived
        }
    }
`;

export const UNARCHIVE_STUDENT = gql`
    mutation UnarchiveStudent($id: ID!) {
        unarchiveStudent(id: $id) {
            id
            archived
        }
    }
`;
