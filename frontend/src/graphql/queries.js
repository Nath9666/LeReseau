import { gql } from "@apollo/client";

export const GET_GRAPH_DATA = gql`
    query GetGraphData {
        students {
            id
            name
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
            name
            promo
            parrains {
                id
                name
                promo
            }
            filliots {
                id
                name
                promo
            }
        }
        students {
            id
            name
            promo
        }
    }
`;
