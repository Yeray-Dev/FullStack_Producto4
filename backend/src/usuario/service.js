/**
 * @file Acceso a datos de los usuarios con Mongoose.
 * Es el único archivo del dominio que usa el modelo Usuario.
 * Devuelve null cuando algo no existe; los errores de GraphQL los lanza resolvers.js.
 * Prompts (IA: Claude, Anthropic):
 * 1. "Ayudame a planificar la encriptacion hash de contraseñas en el producto 3 y a documentarlo en jsdoc"
 */
import mongoose from "mongoose"
import bcrypt from "bcryptjs"
import { Usuario } from "./modelo.js"

const COSTE_HASH = 10

const aDominio = (documento) => {
	if (!documento) return null
	const { _id, ...resto } = documento
	return { id: _id.toString(), ...resto }
}

const idValido = (id) => mongoose.isObjectIdOrHexString(id)

/**
 * Devuelve todos los usuarios, el más reciente primero.
 * @returns {Promise<Object[]>} Lista de usuarios, vacía si no hay ninguno.
 */
export async function listar() {
	const usuarios = await Usuario.find().sort({ createdAt: -1 }).lean()
	return usuarios.map(aDominio)
}

/**
 * Busca un usuario por su id.
 * @param {string} id - Id en formato texto.
 * @returns {Promise<Object|null>} El usuario, o null si no existe o el id no es válido.
 */
export async function buscar(id) {
	if (!idValido(id)) return null
	return aDominio(await Usuario.findById(id).lean())
}

/**
 * Busca un usuario por su email (sin distinguir mayúsculas).
 * Incluye el hash de la contraseña porque lo necesita el login.
 * @param {string} email - Email a buscar.
 * @returns {Promise<Object|null>} El usuario, o null si no existe.
 */
export async function buscarPorEmail(email) {
	return aDominio(await Usuario.findOne({ email }).select("+password").lean())
}

/**
 * Crea un usuario nuevo con la contraseña cifrada.
 * @param {Object} datos - Campos de NuevoUsuario.
 * @returns {Promise<Object>} El usuario creado.
 */
export async function crear(datos) {
	const password = await bcrypt.hash(datos.password, COSTE_HASH)
	const usuario = await Usuario.create({ ...datos, password })
	return aDominio(usuario.toObject())
}

/**
 * Modifica solo los campos recibidos de un usuario.
 * Usa save() para que se ejecuten las validaciones y los hooks del modelo.
 * @param {string} id - Id en formato texto.
 * @param {Object} cambios - Campos de CambiosUsuario.
 * @returns {Promise<Object|null>} El usuario modificado, o null si no existe.
 */
export async function actualizar(id, cambios) {
	if (!idValido(id)) return null
	const usuario = await Usuario.findById(id)
	if (!usuario) return null

	usuario.set(cambios)
	if (cambios.password) usuario.password = await bcrypt.hash(cambios.password, COSTE_HASH)
	await usuario.save()
	return aDominio(usuario.toObject())
}

/**
 * Borra un usuario y devuelve el documento borrado.
 * @param {string} id - Id en formato texto.
 * @returns {Promise<Object|null>} El usuario borrado, o null si no existía.
 */
export async function borrar(id) {
	if (!idValido(id)) return null
	return aDominio(await Usuario.findOneAndDelete({ _id: id }).lean())
}