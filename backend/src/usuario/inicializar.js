/**
 * @file Prepara la colección de usuarios al arrancar.
 * Crea los índices del modelo y siembra los datos de ejemplo.
 */
import { Usuario } from "./modelo.js"
import { sembrarUsuarios } from "./semilla.js"

/**
 * Espera a que los índices estén creados y siembra los datos iniciales.
 * @returns {Promise<void>}
 */
export async function inicializarUsuarios() {
	await Usuario.init()
	await sembrarUsuarios()
}