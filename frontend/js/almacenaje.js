/*
 * Prompts (IA: Claude, Anthropic) Marc
 * 1. "como plantearias el manejo de errores respecto a lo desarollado"
 * 2. "como puedo ver y modificar a mano lo que hay guardado en localStorage desde las herramientas del navegador opera"

 */
/*
 * Prompts (IA: Claude, Anthropic) Yeray
 * 1. "tengo que pasar datos.js a almacenaje.js, ¿las constantes de idiomas, nivel, modalidad, tipo y roles van tal cual o datos.js tiene que desaparecer?"
 * 2. "¿dónde se usa localStorage? ¿cómo estructuro exchanges y users para que persistan?"
 * 3. "formatea este intercambio a la versión que coincida con la de IndexedDB"
 * 4. "he borrado la base de datos pero la flag de siembra sigue activada, ¿cómo la reinicio?"
 * 5. "¿Cómo migro funciones síncronas sobre localStorage a async/await sin romper las páginas que las llaman?"
 * 6. "¿Cómo traduzco los datos del servidor (enums en mayúsculas, ids de texto) al formato que esperan las páginas?" * 5. "¿Cómo migro funciones síncronas sobre localStorage a async/await sin romper las páginas que las llaman?"
 * 6. "¿Cómo traduzco los datos del servidor (enums en mayúsculas, ids de texto) al formato que esperan las páginas?"
 */

/**
 * @file Capa de datos del front (A-06).
 * Mantiene las funciones públicas del Producto 2, pero ahora todas hablan con
 * el servidor a través de graphqlRequest. Ya no usa IndexedDB ni WebStorage.
 * Todas devuelven promesas: quien las llame debe usar await.
 * La conversión entre los valores del front y los enums de GraphQL vive en
 * conversion.js; las páginas nunca ven los valores del servidor.
 */

import { graphqlRequest, ErrorApi } from "./graphql.js"
import {
	intercambioAServidor,
	intercambioDesdeServidor,
	usuarioAServidor,
	usuarioDesdeServidor
} from "./conversion.js"

// Campos que se piden al servidor. Se escriben una sola vez y se reutilizan.
const CAMPOS_USUARIO = `id name email faculty nativeLanguage role createdAt`
const CAMPOS_INTERCAMBIO = `id titulo email fecha descripcion tipo idioma nivel aCambioDe modalidad disponibilidad seleccionado`

/** Indica si el error es "no hay sesión / credenciales no válidas" según el contrato. */
function esNoAutenticado(error) {
	return error instanceof ErrorApi && error.code === "UNAUTHENTICATED"
}


/* ---------- Sesión y usuarios ---------- */

/**
 * Devuelve el usuario de la sesión, o null si no hay sesión.
 */
export async function obtenerUsuarioActivo() {
	try {
		const data = await graphqlRequest(`query { yo { ${CAMPOS_USUARIO} } }`)
		return usuarioDesdeServidor(data.yo)
	} catch (error) {
		if (esNoAutenticado(error))
			return null
		throw error
	}
}

export async function obtenerUsuarios() {
	const data = await graphqlRequest(`query { usuarios { ${CAMPOS_USUARIO} } }`)

	return data.usuarios.map(usuarioDesdeServidor)
}

export async function crearUsuario(datos) {
	const usuario = usuarioAServidor({ ...datos, email: datos.email.trim().toLowerCase() })
	const data = await graphqlRequest(
		`mutation($usuario: NuevoUsuario!) { crearUsuario(usuario: $usuario) { ${CAMPOS_USUARIO} } }`,
		{ usuario }
	)

	return usuarioDesdeServidor(data.crearUsuario)
}

// La regla "no puedes borrar tu propia cuenta" ya no se comprueba aquí:
// queda en manos del servidor (pendiente de confirmar con B y C).
export async function borrarUsuario(id) {
	const data = await graphqlRequest(
		`mutation($id: ID!) { borrarUsuario(id: $id) { ${CAMPOS_USUARIO} } }`,
		{ id }
	)

	return usuarioDesdeServidor(data.borrarUsuario)
}

/**
 * Devuelve el usuario si las credenciales son correctas y null si no.
 * No se pide el token: la sesión viaja en la cookie (B).
 */
export async function loguearUsuario(email, password) {
	const input = { email: email.trim().toLowerCase(), password }

	try {
		const data = await graphqlRequest(
			`mutation($input: LoginInput!) { login(input: $input) { usuario { ${CAMPOS_USUARIO} } } }`,
			{ input }
		)
		return usuarioDesdeServidor(data.login.usuario)
	} catch (error) {
		if (esNoAutenticado(error))
			return null
		throw error
	}
}

export async function cerrarSesion() {
	await graphqlRequest(`mutation { logout }`)
}


/* ---------- Intercambios ---------- */

export async function obtenerIntercambios() {
	const data = await graphqlRequest(`query { intercambios { ${CAMPOS_INTERCAMBIO} } }`)

	return data.intercambios.map(intercambioDesdeServidor)
}

/** Intercambios del usuario de la sesión (todos si es administrador). */
export async function obtenerMisIntercambios() {
	const data = await graphqlRequest(`query { misIntercambios { ${CAMPOS_INTERCAMBIO} } }`)

	return data.misIntercambios.map(intercambioDesdeServidor)
}

/** Devuelve el intercambio creado (con su id). */
export async function publicarIntercambio(intercambio) {
	const data = await graphqlRequest(
		`mutation($intercambio: NuevoIntercambio!) { publicarIntercambio(intercambio: $intercambio) { ${CAMPOS_INTERCAMBIO} } }`,
		{ intercambio: intercambioAServidor(intercambio) }
	)

	return intercambioDesdeServidor(data.publicarIntercambio)
}

export async function borrarIntercambio(id) {
	await graphqlRequest(
		`mutation($id: ID!) { borrarIntercambio(id: $id) { id } }`,
		{ id }
	)
}

/** Devuelve solo los ids de los intercambios seleccionados, como antes. */
export async function obtenerSeleccion() {
	const data = await graphqlRequest(`query { intercambiosSeleccionados { id } }`)

	return data.intercambiosSeleccionados.map(intercambio => intercambio.id)
}

export async function seleccionarIntercambio(id) {
	await graphqlRequest(
		`mutation($id: ID!) { seleccionarIntercambio(id: $id) { id } }`,
		{ id }
	)
}

export async function deseleccionarIntercambio(id) {
	await graphqlRequest(
		`mutation($id: ID!) { deseleccionarIntercambio(id: $id) { id } }`,
		{ id }
	)
}


/* ---------- Provisional ---------- */

// Ya no hace nada: el servidor siembra los datos (backend/src/*/semilla.js).
// Se exporta vacía para que dashboard.js e intercambios.js sigan cargando hasta
// que se quiten sus llamadas; después, borrar esta función.
export async function sembrarIntercambios() {}
