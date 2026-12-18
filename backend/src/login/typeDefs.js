/*
 * Prompts (IA: Claude, Anthropic) Shiny
 * 1. "¿Cómo defino en el esquema GraphQL la mutation login y la query yo para obtener el usuario de la sesión?"
 */
/**
@file Esquema del apartado login
**/

export const typeDefs = `#graphql
    input LoginInput {
        email: String!
        password: String!
    }

    type AuthPayload {
        usuario: Usuario!
    }

    type Mutation {
        "Inicia sesion y guarda el usuario en el servidor."
        login(input: LoginInput!): AuthPayload!

        "Cierra la sesion. Devuelve true aunque no hubiera ninguna."
        logout: Boolean!
    }

    type Query {
        "Devuelve el usuario de la sesion. Lanza UNAUTHENTICATED si no hay."
        yo: Usuario!
    }
`
