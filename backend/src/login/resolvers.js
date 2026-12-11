/**
 * @file Resolvers del login.
 * Comprueban las credenciales y devuelven el token.
 */
import { GraphQLError } from "graphql"
import { autenticar, firmarToken } from "./service.js"
import { exigirUsuario } from "./autorizacion.js"
import { buscar } from "../usuario/service.js"

const credencialesInvalidas = () =>
  new GraphQLError("Email o contraseña incorrectos.", {
    extensions: { code: "CREDENCIALES_INVALIDAS", http: { status: 401 } }
  })

export const resolvers = {
  Mutation: {
    login: async (_padre, { input }) => {
      const usuario = await autenticar(input.email, input.password)
      if (!usuario) throw credencialesInvalidas()
      return { token: firmarToken(usuario), usuario }

    }
  },
  Query: {
  yo: async (_padre, _args, contexto) => {
    const sesion = exigirUsuario(contexto)
    const usuario = await buscar(sesion.id)
    return usuario
  }
}
}
