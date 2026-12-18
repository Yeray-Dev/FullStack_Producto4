/**
 * @file Resolvers del dominio de usuarios.
 * Traducen cada operación del esquema a una llamada del service
 * y convierten los null del service en errores de GraphQL
 */
import { GraphQLError } from "graphql"
import * as service from "./service.js"
import { exigirAdmin, exigirUsuario, exigirPermiso } from "../login/autorizacion.js"
import { validarUsuario } from "./validacion.js"

const noEncontrado = (id) =>
	new GraphQLError(`No existe ningún usuario con id ${id}.`, {
		extensions: { code: "NO_ENCONTRADO", http: { status: 404 } }
	})

const emailRepetido = (email) =>
	new GraphQLError(`Ya existe un usuario con el email ${email}.`, {
		extensions: { code: "EMAIL_REPETIDO", http: { status: 409 } }
	})

const datosInvalidos = (errores) =>
	new GraphQLError("Los datos del usuario no son válidos.", {
		extensions: { code: "DATOS_INVALIDOS", http: { status: 400 }, errores }
	})

/**
 * Espera a que Mongo guarde y traduce el error del índice único de email.
 * @param {Promise<Object>} guardado - Operación del service.
 * @param {string} email - Email que se intentaba guardar.
 * @returns {Promise<Object>} Lo que devuelva el service.
 */
const conErroresClaros = async (guardado, email) => {
	try {
		return await guardado
	} catch (error) {
		if (error.code === 11000) throw emailRepetido(email)
			if (error.name === "ValidationError")
			throw datosInvalidos(Object.values(error.errors).map((fallo) => fallo.message))
		throw error
	}
}

export const resolvers = {
	Query: {
		// Cualquier usuario con sesión puede listar: el dashboard necesita los nombres de los autores.
		usuarios: (_padre, _args, contexto) => {
			exigirUsuario(contexto)
			return service.listar()
		},
		usuario: (_padre, { id }, contexto) => {
			exigirUsuario(contexto)
			return service.buscar(id)
		}
	},

	Mutation: {
		crearUsuario: async (_padre, { usuario }, contexto) => {
			exigirPermiso(contexto, "usuario:crear")
			const errores = validarUsuario(usuario)
			if (errores.length) throw datosInvalidos(errores)
			if (await service.buscarPorEmail(usuario.email)) throw emailRepetido(usuario.email)
			return conErroresClaros(service.crear(usuario), usuario.email)
		},

		actualizarUsuario: async (_padre, { id, cambios }, contexto) => {
			exigirPermiso(contexto, "usuario:editar", { id })
			if (cambios.role) exigirAdmin(contexto)
			const errores = validarUsuario(cambios, false)
			if (errores.length) throw datosInvalidos(errores)
			if (cambios.email) {
				const otro = await service.buscarPorEmail(cambios.email)
				if (otro && otro.id !== id) throw emailRepetido(cambios.email)
			}
			const actualizado = await conErroresClaros(service.actualizar(id, cambios), cambios.email)
			if (!actualizado) throw noEncontrado(id)
			return actualizado
		},


		borrarUsuario: async (_padre, { id }, contexto) => {
			const admin = exigirPermiso(contexto, "usuario:borrar")
			if (String(admin.id) === String(id)) throw new GraphQLError("No puedes borrar tu propia cuenta.", { extensions: { code: "FORBIDDEN", http: { status: 403 } } })
			const borrado = await service.borrar(id)
			if (!borrado) throw noEncontrado(id)
			return borrado
		}
	}
}