/**
 * @file Resolvers del dominio de usuarios.
 * Traducen cada operación del esquema a una llamada del service
 * y convierten los null del service en errores de GraphQL
 */
import { GraphQLError } from "graphql"
import * as service from "./service.js"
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
const conEmailUnico = async (guardado, email) => {
	try {
		return await guardado
	} catch (error) {
		if (error.code === 11000) throw emailRepetido(email)
		throw error
	}
}

export const resolvers = {
	Query: {
		usuarios: () => service.listar(),
		usuario: (_padre, { id }) => service.buscar(id)
	},

	Mutation: {
		crearUsuario: async (_padre, { usuario }) => {
			const errores = validarUsuario(usuario)
			if (errores.length) throw datosInvalidos(errores)
			if (await service.buscarPorEmail(usuario.email)) throw emailRepetido(usuario.email)
			return conEmailUnico(service.crear(usuario), usuario.email)
		},

		actualizarUsuario: async (_padre, { id, cambios }) => {
			const errores = validarUsuario(cambios, false)
			if (errores.length) throw datosInvalidos(errores)
			if (cambios.email) {
				const otro = await service.buscarPorEmail(cambios.email)
				if (otro && otro.id !== id) throw emailRepetido(cambios.email)
			}
			const actualizado = await conEmailUnico(service.actualizar(id, cambios), cambios.email)
			if (!actualizado) throw noEncontrado(id)
			return actualizado
		},

		borrarUsuario: async (_padre, { id }) => {
			const borrado = await service.borrar(id)
			if (!borrado) throw noEncontrado(id)
			return borrado
		}
	}
}