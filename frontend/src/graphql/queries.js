import { gql } from "@apollo/client";

export const GET_GRAPH_DATA = gql`
    query GetGraphData {
        students {
            id
            firstName
            lastName
            promo
        }
        relations {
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

export const GET_STUDENT = gql`
    query GetStudent($id: ID!) {
        student(id: $id) {
            id
            firstName
            lastName
            promo
            parrains {
                id
                firstName
                lastName
                promo
            }
            filliots {
                id
                firstName
                lastName
                promo
            }
        }
        students {
            id
            firstName
            lastName
            promo
        }
    }
`;
