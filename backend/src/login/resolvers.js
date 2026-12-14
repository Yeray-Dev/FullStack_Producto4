/**
 * @file Resolvers del login.
 * Comprueban las credenciales y manejan la sesion del servidor.
 */
import { GraphQLError } from "graphql"
import { autenticar } from "./service.js"
import { buscar } from "../usuario/service.js"

const credencialesInvalidas = () =>
	new GraphQLError("Email o contraseña incorrectos.", {
		extensions: { code: "CREDENCIALES_INVALIDAS", http: { status: 401 } }
	})

// Abre la sesion y espera a que quede guardada.
// Primero cambia el identificador, por seguridad.
const abrirSesion = (req, usuario) =>
	new Promise((resolve, reject) => {
		req.session.regenerate((error) => {
			if (error) return reject(error)
			req.session.usuario = { id: usuario.id, role: usuario.role, email: usuario.email }
			req.session.save((error) => (error ? reject(error) : resolve()))
		})

    
	})

export const resolvers = {
	Mutation: {
		login: async (_padre, { input }, contexto) => {
			const usuario = await autenticar(input.email, input.password)
			if (!usuario) throw credencialesInvalidas()
			await abrirSesion(contexto.req, usuario)
			return usuario
		},

		logout: (_padre, _args, contexto) =>
			new Promise((resolve, reject) => {
				contexto.req.session.destroy((error) => (error ? reject(error) : resolve(true)))
			})
	},

	Query: {
		yo: (_padre, _args, contexto) =>
			contexto.usuario ? buscar(contexto.usuario.id) : null
	}
}