/**
 * @file Acceso a datos de los usuarios en MongoDB.
 * Equivale a la parte de usuarios de almacenaje.js del Producto 2.
 * Es el único archivo del dominio que conoce la base de datos.
 * Devuelve null cuando algo no existe; los errores de GraphQL los lanza resolvers.js.
* Prompts (IA: Claude, Anthropic):
 * 1. "Ayudame a planificar la encriptacion hash de contraseñas en el producto 3 y a documentarlo en jsdoc"
 */
import { ObjectId } from "mongodb"
import bcrypt from "bcryptjs"
import { db } from "../db/connection.js"

const coleccion = () => db.collection("usuarios")

const SIN_PASSWORD = { projection: { password: 0 } }
const COSTE_HASH = 10

const normalizarEmail = (email) => email.trim().toLowerCase()
const hoy = () => new Date().toISOString().slice(0, 10)

/**
 * Convierte un documento de Mongo al objeto Usuario de GraphQL (_id -> id).
 * @param {Object|null} documento - Documento leído de MongoDB.
 * @returns {Object|null} El usuario con id de texto, o null.
 */
const aDominio = (documento) => {
	if (!documento) return null
	const { _id, ...resto } = documento
	return { id: _id.toString(), ...resto }
}

/**
 * Convierte el id de texto en ObjectId.
 * @param {string} id - Id que llega del cliente.
 * @returns {ObjectId|null} El ObjectId, o null si el formato no es válido.
 */
const aObjectId = (id) => (ObjectId.isValid(id) ? new ObjectId(id) : null)

/**
 * Devuelve todos los usuarios, el más reciente primero.
 * @returns {Promise<Object[]>} Lista de usuarios, vacía si no hay ninguno.
 */
export async function listar() {
	const documentos = await coleccion().find({}, SIN_PASSWORD).sort({ createdAt: -1 }).toArray()
	return documentos.map(aDominio)
}

/**
 * Busca un usuario por su id.
 * @param {string} id - Id en formato texto.
 * @returns {Promise<Object|null>} El usuario, o null si no existe o el id no es válido.
 */
export async function buscar(id) {
	const _id = aObjectId(id)
	if (!_id) return null
	return aDominio(await coleccion().findOne({ _id }, SIN_PASSWORD))
}

/**
 * Busca un usuario por su email (sin distinguir mayúsculas).
 * Incluye el hash de la contraseña porque lo necesita el login.
 * @param {string} email - Email a buscar.
 * @returns {Promise<Object|null>} El usuario, o null si no existe.
 */
export async function buscarPorEmail(email) {
	return aDominio(await coleccion().findOne({ email: normalizarEmail(email) }))
}

/**
 * Crea un usuario nuevo con la contraseña cifrada.
 * El id lo genera Mongo y la fecha de alta el servidor.
 * @param {Object} datos - Campos de NuevoUsuario.
 * @returns {Promise<Object>} El usuario creado.
 */
export async function crear(datos) {
	const documento = {
		...datos,
		email: normalizarEmail(datos.email),
		password: await bcrypt.hash(datos.password, COSTE_HASH),
		createdAt: hoy()
	}
	const { insertedId } = await coleccion().insertOne(documento)
	return aDominio({ ...documento, _id: insertedId })
}

/**
 * Modifica solo los campos recibidos de un usuario.
 * Si cambia la contraseña, guarda su hash.
 * @param {string} id - Id en formato texto.
 * @param {Object} cambios - Campos de CambiosUsuario.
 * @returns {Promise<Object|null>} El usuario modificado, o null si no existe.
 */
export async function actualizar(id, cambios) {
	const _id = aObjectId(id)
	if (!_id) return null

	const datos = { ...cambios }
	if (datos.email) datos.email = normalizarEmail(datos.email)
	if (datos.password) datos.password = await bcrypt.hash(datos.password, COSTE_HASH)
	if (Object.keys(datos).length === 0) return buscar(id)

	return aDominio(await coleccion().findOneAndUpdate(
		{ _id },
		{ $set: datos },
		{ returnDocument: "after", ...SIN_PASSWORD }
	))
}

/**
 * Borra un usuario y devuelve el documento borrado.
 * @param {string} id - Id en formato texto.
 * @returns {Promise<Object|null>} El usuario borrado, o null si no existía.
 */
export async function borrar(id) {
	const _id = aObjectId(id)
	if (!_id) return null
	return aDominio(await coleccion().findOneAndDelete({ _id }, SIN_PASSWORD))
}