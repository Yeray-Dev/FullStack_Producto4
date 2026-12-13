/**
 * @file Prepara la colección de intercambios al arrancar.
 * Crea los índices del modelo y siembra los datos de ejemplo.
 */
import { Intercambio } from "./modelo.js"
import { sembrarIntercambios } from "./semilla.js"

/**
 * Espera a que los índices estén creados y siembra los datos iniciales.
 * @returns {Promise<void>}
 */
export async function inicializarIntercambios() {
	await Intercambio.init()
	await sembrarIntercambios()
}