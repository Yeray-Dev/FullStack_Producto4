/**
 * @file Acceso a datos de los intercambios en MongoDB.
 * Es el único módulo del dominio que conoce la base de datos.
 * Devuelve null cuando algo no existe; los errores de GraphQL los lanza resolvers.js.
 */
import { ObjectId } from "mongodb"
import { db } from "../db/connection.js"

const coleccion = () => db.collection("intercambios")

const aDominio = (documento) => {
  if (!documento) return null
  const { _id, ...resto } = documento
  return { id: _id.toString(), ...resto }
}

const aObjectId = (id) => (ObjectId.isValid(id) ? new ObjectId(id) : null)

/**
 * Devuelve todos los intercambios, el más reciente primero.
 * @returns {Promise<Object[]>} Lista de intercambios, vacía si no hay ninguno.
 */
export async function listar() {
  const documentos = await coleccion().find().sort({ fecha: -1 }).toArray()
  return documentos.map(aDominio)
}

/**
 * Busca un intercambio por su id.
 * @param {string} id - Id en formato texto.
 * @returns {Promise<Object|null>} El intercambio, o null si no existe o el id no es válido.
 */
export async function buscar(id) {
  const _id = aObjectId(id)
  if (!_id) return null
  return aDominio(await coleccion().findOne({ _id }))
}

/**
 * Devuelve los intercambios marcados como seleccionados.
 * @returns {Promise<Object[]>} Lista de intercambios, vacía si no hay ninguno.
 */
export async function listarSeleccionados() {
  const documentos = await coleccion()
    .find({ seleccionado: true })
    .sort({ fecha: -1 })
    .toArray()
  return documentos.map(aDominio)
}

/**
 * Crea un intercambio nuevo. Nace siempre sin seleccionar.
 * @param {Object} datos - Campos del intercambio que llegan del cliente.
 * @returns {Promise<Object>} El intercambio creado, con su id generado por Mongo.
 */
export async function crear(datos) {
  const documento = { ...datos, seleccionado: false }
  const { insertedId } = await coleccion().insertOne(documento)
  return aDominio({ ...documento, _id: insertedId })
}

/**
 * Borra un intercambio y devuelve el documento borrado.
 * @param {string} id - Id en formato texto.
 * @returns {Promise<Object|null>} El intercambio borrado, o null si no existía.
 */
export async function borrar(id) {
  const _id = aObjectId(id)
  if (!_id) return null
  return aDominio(await coleccion().findOneAndDelete({ _id }))
}

/**
 * Marca o desmarca un intercambio como seleccionado.
 * @param {string} id - Id en formato texto.
 * @param {boolean} valor - true para seleccionar, false para quitar la marca.
 * @returns {Promise<Object|null>} El intercambio actualizado, o null si no existe.
 */
export async function marcarSeleccion(id, valor) {
  const _id = aObjectId(id)
  if (!_id) return null
  const documento = await coleccion().findOneAndUpdate(
    { _id },
    { $set: { seleccionado: valor } },
    { returnDocument: "after" }
  )
  return aDominio(documento)
}