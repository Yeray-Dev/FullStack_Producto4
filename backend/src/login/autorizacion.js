import { GraphQLError } from "graphql"

export function exigirUsuario(contexto) {
  if (!contexto.usuario) throw new GraphQLError("Debes iniciar sesión.", {
    extensions: { code: "NO_AUTENTICADO", http: { status: 401 } }
  })
  return contexto.usuario
}

export function exigirAdmin(contexto) {
  const usuario = exigirUsuario(contexto)
  if (usuario.role !== "ADMIN") throw new GraphQLError("No tienes permisos.", {
    extensions: { code: "SIN_PERMISOS", http: { status: 403 } }
  })
  return usuario
}