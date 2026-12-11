/**
 * @file Validación de los datos de un usuario.
 * Comprueba lo que el esquema GraphQL no puede: el contenido de los campos.
 * No lanza errores de GraphQL, devuelve una lista de fallos.
 * Prompts (IA: Claude, Anthropic):
 * 1. "Ayudame a estructurar y planificar correctamente los cambios que requiere el producto 3"
 * 2. "Ayudame a verificar y corregir la documentación jsdoc del producto"
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

/**
 * Valida los datos de un usuario nuevo o los cambios de uno existente.
 * En los cambios solo se comprueban los campos que se envían.
 * @param {Object} datos - Campos de NuevoUsuario o de CambiosUsuario.
 * @param {boolean} [esNuevo=true] - true para un alta, false para una modificación.
 * @returns {string[]} Lista de errores. Vacía si todo está bien.
 */
export function validarUsuario(datos, esNuevo = true) {
	const errores = []
	const revisar = (campo) => esNuevo || campo in datos

	if (revisar("name") && !datos.name?.trim())
		errores.push("El nombre es obligatorio.")

	if (revisar("email") && !EMAIL.test(datos.email?.trim() ?? ""))
		errores.push("El email no es válido.")

	if (revisar("password") && (datos.password ?? "").length < MIN_PASSWORD)
		errores.push(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`)

	if (revisar("faculty") && !datos.faculty?.trim())
		errores.push("La facultad es obligatoria.")

	if (revisar("nativeLanguage") && !datos.nativeLanguage?.trim())
		errores.push("El idioma nativo es obligatorio.")

	if (revisar("role") && !datos.role)
		errores.push("El rol es obligatorio.")

	return errores
}