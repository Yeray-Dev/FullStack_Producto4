/**
 * @file Esquema GraphQL del módulo de intercambios.
 * Declara los tipos, consultas y mutaciones que expone el API.
 * Los datos los resuelve resolvers.js y el acceso a Mongo vive en service.js.
 */
export const typeDefs = `#graphql

  enum Tipo { OFFER REQUEST }
  enum Idioma { DE CA ES FR EN IT JA PT }
  enum Nivel { A1 A2 B1 B2 C1 C2 NT }
  enum Modalidad { IN_PERSON ONLINE BOTH }

  "Quien publica el intercambio. Solo los datos que se ven en la tarjeta."
  type Autor {
    name: String!
    faculty: String!
  }

  type Intercambio {
    id: ID!
    titulo: String!
    email: String!
    fecha: String!
    descripcion: String!
    tipo: Tipo!
    idioma: Idioma!
    nivel: Nivel!
    aCambioDe: Idioma!
    modalidad: Modalidad!
    disponibilidad: String!
    "true si lo ha seleccionado el usuario de la sesión."
    seleccionado: Boolean!
    "Null si el usuario ya no existe."
    autor: Autor
  }

  "Total de intercambios publicados en un idioma."
  type IdiomaTotal {
    idioma: Idioma!
    total: Int!
  }

  input NuevoIntercambio {
    titulo: String!
    "Opcional: por defecto, el email del usuario de la sesión. Solo un ADMIN puede indicar otro."
    email: String
    fecha: String!
    descripcion: String!
    tipo: Tipo!
    idioma: Idioma!
    nivel: Nivel!
    aCambioDe: Idioma!
    modalidad: Modalidad!
    disponibilidad: String!
  }

  type Query {
    "Devuelve todos los intercambios publicados."
    intercambios: [Intercambio!]!

    "Busca un intercambio por su id. Devuelve null si no existe."
    intercambio(id: ID!): Intercambio

    "Devuelve solo los intercambios marcados como seleccionados."
    intercambiosSeleccionados: [Intercambio!]!

    "Intercambios del usuario de la sesión (todos si es ADMIN)."
    misIntercambios: [Intercambio!]!

    "Total de intercambios por idioma. Solo ADMIN."
    intercambiosPorIdioma: [IdiomaTotal!]!
  }

  type Mutation {
    "Publica un intercambio nuevo. Nace siempre con seleccionado en false."
    publicarIntercambio(intercambio: NuevoIntercambio!): Intercambio!

    "Borra un intercambio y devuelve el borrado. Lanza NO_ENCONTRADO si el id no existe."
    borrarIntercambio(id: ID!): Intercambio!

    "Marca un intercambio como seleccionado. Lanza NO_ENCONTRADO si el id no existe."
    seleccionarIntercambio(id: ID!): Intercambio!

    "Quita la marca de seleccionado. Lanza NO_ENCONTRADO si el id no existe."
    deseleccionarIntercambio(id: ID!): Intercambio!
  }
`