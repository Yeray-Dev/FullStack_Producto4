/**
 * @file Validación de los datos de un intercambio.
 * Solo comprueba lo que el esquema GraphQL no puede: contenido y reglas
 * entre campos. No lanza errores de GraphQL, devuelve una lista de fallos.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/

/**
 * Valida los datos de un intercambio nuevo.
 * @param {Object} datos - Los campos que llegan del cliente.
 * @returns {string[]} Lista de errores. Vacía si todo está bien.
 */
export function validarNuevo(datos) {
  const errores = []

  if (!datos.titulo.trim()) errores.push("El título es obligatorio.")

  if (!EMAIL.test(datos.email)) errores.push("El email no es válido.")

  if (!FECHA.test(datos.fecha))
    errores.push("La fecha debe tener el formato AAAA-MM-DD.")

  if (!datos.descripcion.trim())
    errores.push("La descripción es obligatoria.")

  if (datos.descripcion.length > 500)
    errores.push("La descripción no puede superar los 500 caracteres.")

  if (!datos.disponibilidad.trim())
    errores.push("La disponibilidad es obligatoria.")

  if (datos.idioma === datos.aCambioDe)
    errores.push("El idioma y el idioma a cambio no pueden ser el mismo.")

  return errores
}