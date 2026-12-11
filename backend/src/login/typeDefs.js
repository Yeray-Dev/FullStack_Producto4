/**
@file Esquema del apartado login
**/

export const typeDefs = `#graphql
    input LoginInput {
        email: String!
        password: String!
    }

    type AuthPayload {
        token: String!
        usuario: Usuario!

    }
    type Mutation {
        login(input: LoginInput!): AuthPayload!
    }
     type Query {
    "Devuelve el usuario"
    yo: Usuario!
    }
`;