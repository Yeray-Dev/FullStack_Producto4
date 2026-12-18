/*
 * Prompts (IA: Claude, Anthropic) Shiny
 * 1. "¿Cómo diseño una tabla de permisos por rol y una función que compruebe si un usuario puede hacer una acción?"
 * 2. "¿Cómo combino permisos por rol con comprobaciones de propiedad, por ejemplo ser el autor del recurso?"
 */
/**
 * @file Comprobaciones de acceso para los resolvers.
 */
import { GraphQLError } from "graphql"
import { puede } from "./permisos.js"

const noAutenticado = () =>
	new GraphQLError("Debes iniciar sesion.", {
		extensions: { code: "UNAUTHENTICATED", http: { status: 401 } }
	})

const sinPermiso = () =>
	new GraphQLError("No tienes permiso para hacer esto.", {
		extensions: { code: "FORBIDDEN", http: { status: 403 } }
	})

/** Exige que haya sesion iniciada. */
export function exigirUsuario(contexto) {
	if (!contexto.usuario) throw noAutenticado()
	return contexto.usuario
}

/** Exige sesion y ademas permiso para esa accion sobre ese recurso. */
export function exigirPermiso(contexto, accion, recurso) {
	const usuario = exigirUsuario(contexto)
	if (!puede(usuario, accion, recurso)) throw sinPermiso()
	return usuario
}

/** Exige que el usuario sea administrador. */
export function exigirAdmin(contexto) {
	const usuario = exigirUsuario(contexto)
	if (usuario.role !== "ADMIN") throw sinPermiso()
	return usuario
}
