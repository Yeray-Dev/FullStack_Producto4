/*
 * Prompts (IA: Claude, Anthropic) Marc
 * 1. "¿Cuándo uso lean() y populate() y cómo hago una agregación para contar intercambios por idioma?"
 * 2. "¿Cómo filtro lo que ve cada rol en las consultas?"
 */
/**
 * @file Acceso a datos de los intercambios con Mongoose.
 * Es el único módulo del dominio que usa el modelo Intercambio.
 * Devuelve null cuando algo no existe; los errores de GraphQL los lanza resolvers.js.
 */
import mongoose from "mongoose"
import { Intercambio } from "./modelo.js"

const AUTOR = { path: "autor", select: "name faculty" }

const aDominio = (documento, usuarioId) => {
	if (!documento) return null
	const { _id, seleccionadoPor = [], ...resto } = documento
	return {
		id: _id.toString(),
		...resto,
		seleccionado: seleccionadoPor.some((id) => id.toString() === usuarioId)
	}
}

const idValido = (id) => mongoose.isObjectIdOrHexString(id)

/**
 * Devuelve todos los intercambios, el más reciente primero.
 * @param {string} [usuarioId] - Usuario de la sesión, para saber cuáles ha seleccionado.
 * @returns {Promise<Object[]>} Lista de intercambios, vacía si no hay ninguno.
 */
export async function listar(usuarioId) {
	const intercambios = await Intercambio.find().sort({ fecha: -1 }).populate(AUTOR).lean()
	return intercambios.map((intercambio) => aDominio(intercambio, usuarioId))
}

/**
 * Busca un intercambio por su id.
 * @param {string} id - Id en formato texto.
 * @param {string} [usuarioId] - Usuario de la sesión.
 * @returns {Promise<Object|null>} El intercambio, o null si no existe o el id no es válido.
 */
export async function buscar(id, usuarioId) {
	if (!idValido(id)) return null
	return aDominio(await Intercambio.findById(id).populate(AUTOR).lean(), usuarioId)
}

/**
 * Devuelve los intercambios publicados con un email, el más reciente primero.
 * @param {string} email - Email del autor.
 * @param {string} [usuarioId] - Usuario de la sesión.
 * @returns {Promise<Object[]>} Lista de intercambios, vacía si no hay ninguno.
 */
export async function listarPorEmail(email, usuarioId) {
	const intercambios = await Intercambio.find({ email }).sort({ fecha: -1 }).populate(AUTOR).lean()
	return intercambios.map((intercambio) => aDominio(intercambio, usuarioId))
}

/**
 * Cuenta los intercambios de cada idioma.
 * @returns {Promise<{ idioma: string, total: number }[]>} Del idioma con más al que menos.
 */
export async function totalesPorIdioma() {
	const filas = await Intercambio.aggregate([
		{ $group: { _id: "$idioma", total: { $sum: 1 } } },
		{ $sort: { total: -1, _id: 1 } }
	])
	return filas.map(({ _id, total }) => ({ idioma: _id, total }))
}

/**
 * Devuelve los intercambios que ha seleccionado un usuario.
 * @param {string} usuarioId - Usuario de la sesión.
 * @returns {Promise<Object[]>} Lista de intercambios, vacía si no hay ninguno.
 */
export async function listarSeleccionados(usuarioId) {
	const intercambios = await Intercambio.find({ seleccionadoPor: usuarioId })
		.sort({ fecha: -1 })
		.populate(AUTOR)
		.lean()
	return intercambios.map((intercambio) => aDominio(intercambio, usuarioId))
}

/**
 * Crea un intercambio nuevo. Nace siempre sin seleccionar.
 * @param {Object} datos - Campos del intercambio que llegan del cliente.
 * @returns {Promise<Object>} El intercambio creado, con su autor.
 */
export async function crear(datos) {
	const intercambio = await Intercambio.create(datos)
	return buscar(intercambio.id)
}

/**
 * Borra un intercambio y devuelve el documento borrado.
 * @param {string} id - Id en formato texto.
 * @returns {Promise<Object|null>} El intercambio borrado, o null si no existía.
 */
export async function borrar(id) {
	if (!idValido(id)) return null
	return aDominio(await Intercambio.findOneAndDelete({ _id: id }).populate(AUTOR).lean())
}

/**
 * Añade o quita a un usuario de la lista de quienes han seleccionado un intercambio.
 * @param {string} id - Id del intercambio.
 * @param {string} usuarioId - Usuario de la sesión.
 * @param {boolean} valor - true para seleccionar, false para quitar la marca.
 * @returns {Promise<Object|null>} El intercambio actualizado, o null si no existe.
 */
export async function marcarSeleccion(id, usuarioId, valor) {
	if (!idValido(id)) return null
	const cambio = { seleccionadoPor: usuarioId }
	const intercambio = await Intercambio.findByIdAndUpdate(
		id,
		valor ? { $addToSet: cambio } : { $pull: cambio },
		{ returnDocument: "after" }
	).populate(AUTOR).lean()
	return aDominio(intercambio, usuarioId)
}
