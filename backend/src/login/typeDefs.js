/**
@file Esquema del apartado login
**/

export const typeDefs = `#graphql
    input LoginInput {
        email: String!
        password: String!
    }

    type Mutation {
        "Inicia sesion y guarda el usuario en el servidor."
        login(input: LoginInput!): Usuario!

        "Cierra la sesion. Devuelve true aunque no hubiera ninguna."
        logout: Boolean!
    }

    type Query {
        "Devuelve el usuario de la sesion, o null si no hay ninguna."
        yo: Usuario
    }
        `