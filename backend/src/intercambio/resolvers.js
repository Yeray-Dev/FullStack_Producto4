/**
 * @file Resolvers del módulo de intercambios.
 * Traducen cada operación del esquema a una llamada del service.
 * Aquí es donde un null del service se convierte en un error de GraphQL.
 * Los permisos se preguntan con exigirPermiso (política en login/permisos.js).
 * Tras cambiar datos se avisa por Socket.io (eventos en socket.js).
 */
import { GraphQLError } from "graphql"
import * as service from "./service.js"
import { exigirUsuario, exigirPermiso } from "../login/autorizacion.js"
import { validarNuevo } from "./validacion.js"
import { emitir, salaUsuario } from "../socket.js"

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
    intercambios: (_padre, _args, contexto) =>
      service.listar(exigirPermiso(contexto, "intercambio:listar").id),
    intercambio: (_padre, { id }, contexto) =>
      service.buscar(id, exigirPermiso(contexto, "intercambio:listar").id),
    intercambiosSeleccionados: (_padre, _args, contexto) =>
      service.listarSeleccionados(exigirUsuario(contexto).id),
    misIntercambios: (_padre, _args, contexto) => {
      const usuario = exigirUsuario(contexto)
      return usuario.role === "ADMIN"
        ? service.listar(usuario.id)
        : service.listarPorEmail(usuario.email, usuario.id)
    },
    intercambiosPorIdioma: (_padre, _args, contexto) => {
      exigirPermiso(contexto, "estadisticas:ver")
      return service.totalesPorIdioma()
    },
  },
  Mutation: {
    publicarIntercambio: async (_padre, { intercambio }, contexto) => {
      const usuario = exigirPermiso(contexto, "intercambio:crear")
      // Sin email se usa el de la sesión. Publicar con otro email equivale a
      // tocar un intercambio ajeno: solo lo permite "intercambio:editar" sobre ese email (ADMIN).
      const datos = { ...intercambio, email: (intercambio.email || usuario.email).toLowerCase() }
      exigirPermiso(contexto, "intercambio:editar", { email: datos.email })
      const errores = validarNuevo(datos)
      if (errores.length) throw datosInvalidos(errores)
      const creado = await service.crear(datos)
      emitir("intercambio:nuevo", {
        id: creado.id, titulo: creado.titulo, idioma: creado.idioma, tipo: creado.tipo, por: usuario.id,
      })
      return creado
    },

    borrarIntercambio: async (_padre, { id }, contexto) => {
      const usuario = exigirUsuario(contexto)
      const existente = await service.buscar(id)
      if (!existente) throw noEncontrado(id)
      exigirPermiso(contexto, "intercambio:borrar", existente)
      const borrado = await service.borrar(id)
      if (!borrado) throw noEncontrado(id)
      emitir("intercambio:borrado", { id, por: usuario.id })
      return borrado
    },

    seleccionarIntercambio: async (_padre, { id }, contexto) => {
      const usuario = exigirPermiso(contexto, "intercambio:seleccionar")
      const seleccionado = await service.marcarSeleccion(id, usuario.id, true)
      if (!seleccionado) throw noEncontrado(id)
      // La selección es por usuario: solo avisa a sus otras pestañas.
      emitir("intercambio:seleccionado", { id, seleccionado: true, por: usuario.id }, salaUsuario(usuario.id))
      return seleccionado
    },

    deseleccionarIntercambio: async (_padre, { id }, contexto) => {
      const usuario = exigirPermiso(contexto, "intercambio:seleccionar")
      const deseleccionado = await service.marcarSeleccion(id, usuario.id, false)
      if (!deseleccionado) throw noEncontrado(id)
      emitir("intercambio:seleccionado", { id, seleccionado: false, por: usuario.id }, salaUsuario(usuario.id))
      return deseleccionado
    },
  },
}
