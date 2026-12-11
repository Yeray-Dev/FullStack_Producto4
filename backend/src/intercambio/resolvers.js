/**
 * @file Resolvers del módulo de intercambios.
 * Traducen cada operación del esquema a una llamada del service.
 * Aquí es donde un null del service se convierte en un error de GraphQL.
 */
import { GraphQLError } from "graphql"
import * as service from "./service.js"
import { validarNuevo } from "./validacion.js"

const noEncontrado = (id) => 
  new GraphQLError(`No existe ningún intercambio con id ${id}.`, {
    extensions: { code: "NO_ENCONTRADO", http: { status: 404 } },
  })
  const datosInvalidos = (errores) =>
  new GraphQLError("Los datos del intercambio no son válidos.", {
    extensions: { code: "DATOS_INVALIDOS", http: { status: 400 }, errores },
  })

  

export const resolvers = {
  Query: {
    intercambios: () => service.listar(),
    intercambio: (_padre, { id }) => service.buscar(id),
    intercambiosSeleccionados: () => service.listarSeleccionados(),
  },

  Mutation: {
    publicarIntercambio: (_padre, { intercambio }) => {
      const errores = validarNuevo(intercambio)
      if (errores.length) throw datosInvalidos(errores)
      return service.crear(intercambio)
    },
    borrarIntercambio: async (_padre, { id }) => {
      const borrado = await service.borrar(id)
      if (!borrado) throw noEncontrado(id)
      return borrado
    },

    seleccionarIntercambio: async (_padre, { id }) => {
      const seleccionado = await service.marcarSeleccion(id, true)
      if (!seleccionado) throw noEncontrado(id)
      return seleccionado
    },

    deseleccionarIntercambio: async (_padre, { id }) => {
      const deseleccionado = await service.marcarSeleccion(id, false)
      if (!deseleccionado) throw noEncontrado(id)
      return deseleccionado
    },
}
}