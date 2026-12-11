/**
 * @file Esquema GraphQL del dominio de usuarios.
 * Traslada a GraphQL las funciones de usuarios de almacenaje.js (Producto 2).
 * Los datos los resuelve resolvers.js y el acceso a MongoDB está en service.js.
 */
export const typeDefs = `#graphql

  "Rol del usuario dentro de Tándem."
  enum Rol { STUDENT ADMIN }

  "Usuario de la plataforma. La contraseña nunca se devuelve."
  type Usuario {
    id: ID!
    name: String!
    email: String!
    faculty: String!
    nativeLanguage: String!
    role: Rol!
    createdAt: String!
  }

  "Datos para dar de alta un usuario. id y createdAt los pone el servidor."
  input NuevoUsuario {
    name: String!
    email: String!
    password: String!
    faculty: String!
    nativeLanguage: String!
    role: Rol!
  }

  "Campos que se pueden modificar. Solo se cambian los que se envían."
  input CambiosUsuario {
    name: String
    email: String
    password: String
    faculty: String
    nativeLanguage: String
    role: Rol
  }

  type Query {
    "Devuelve todos los usuarios."
    usuarios: [Usuario!]!

    "Busca un usuario por su id. Devuelve null si no existe."
    usuario(id: ID!): Usuario
  }

  type Mutation {
    "Da de alta un usuario. Lanza EMAIL_REPETIDO si el email ya existe."
    crearUsuario(usuario: NuevoUsuario!): Usuario!

    "Modifica un usuario. Lanza NO_ENCONTRADO si el id no existe."
    actualizarUsuario(id: ID!, cambios: CambiosUsuario!): Usuario!

    "Borra un usuario y lo devuelve. Lanza NO_ENCONTRADO si el id no existe."
    borrarUsuario(id: ID!): Usuario!
  }
`