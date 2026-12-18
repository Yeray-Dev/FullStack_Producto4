/*
 * Prompts (IA: Claude, Anthropic) Shiny
 * 1. "¿Cómo implemento login y logout con sesión de servidor en un resolver, guardando solo id, rol y email en la sesión?"
 * 2. "¿Cómo destruyo la sesión y limpio la cookie al cerrar sesión?"
 */
/**
 * @file Resolvers del login.
 */
import { GraphQLError } from "graphql"
import { autenticar } from "./service.js"
import { exigirUsuario } from "./autorizacion.js"
import { buscar } from "../usuario/service.js"

// Error que se lanza cuando el email o la contraseña no son correctos.
const credencialesInvalidas = () =>
	new GraphQLError("Email o contraseña incorrectos.", {
		extensions: { code: "UNAUTHENTICATED", http: { status: 401 } }
	})

// Abre la sesion del usuario y espera a que quede guardada.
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
			return { usuario }
		},

		logout: (_padre, _args, contexto) =>
			new Promise((resolve, reject) => {
				contexto.req.session.destroy((error) => (error ? reject(error) : resolve(true)))
			})
	},

	Query: {
		yo: (_padre, _args, contexto) => buscar(exigirUsuario(contexto).id)
	}
}
