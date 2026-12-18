/*
 * Prompts (IA: Claude, Anthropic) Shiny
 * 1. "¿Cómo diseño una tabla de permisos por rol y una función que compruebe si un usuario puede hacer una acción?"
 * 2. "¿Cómo combino permisos por rol con comprobaciones de propiedad, por ejemplo ser el autor del recurso?"
 */
/**
 * @file Tabla de permisos: que puede hacer cada rol.
 */

const PERMISOS = {
	STUDENT: [
		"intercambio:listar",
		"intercambio:crear",
		"intercambio:seleccionar",
		"intercambio:editar:propio",
		"intercambio:borrar:propio",
		"usuario:ver:propio",
		"usuario:editar:propio"
	],
	ADMIN: [
		"intercambio:listar",
		"intercambio:crear",
		"intercambio:seleccionar",
		"intercambio:editar:todos",
		"intercambio:borrar:todos",
		"usuario:listar",
		"usuario:crear",
		"usuario:ver:todos",
		"usuario:editar:todos",
		"usuario:borrar:todos",
		"estadisticas:ver"
	]
}

// Dice si el recurso es del usuario.
function esSuyo(usuario, accion, recurso) {
	if (!recurso) return false
	const [tipo] = accion.split(":")
	if (tipo === "intercambio") return recurso.email === usuario.email
	if (tipo === "usuario") return String(recurso.id ?? recurso._id) === String(usuario.id)
	return false
}

/**
 * Dice si un usuario puede hacer una accion sobre un recurso.
 * @param {Object|null} usuario - El de la sesion: { id, role, email }.
 * @param {string} accion - Por ejemplo "intercambio:borrar".
 * @param {Object} [recurso] - El documento afectado, si lo hay.
 * @returns {boolean} true si puede hacerlo.
 */
export function puede(usuario, accion, recurso) {
	if (!usuario) return false
	const permisos = PERMISOS[usuario.role] ?? []
	if (permisos.includes(accion)) return true
	if (permisos.includes(`${accion}:todos`)) return true
	if (permisos.includes(`${accion}:propio`)) return esSuyo(usuario, accion, recurso)
	return false
}
