/*
 * Prompts (IA: Claude, Anthropic) Shiny
 * 1. "¿Cómo compruebo una contraseña con bcrypt sin revelar si falló el email o la contraseña?"
 */
/**
 * @file Logica del login: comprobar las credenciales.
 */
import bcrypt from "bcryptjs"
import { buscarPorEmail } from "../usuario/service.js"

/**
 * Comprueba el email y la contraseña.
 * @param {string} email - Email que escribe el usuario.
 * @param {string} password - Contraseña sin cifrar.
 * @returns {Promise<Object|null>} El usuario si coinciden, null si no.
 */
export async function autenticar(email, password) {
	const usuario = await buscarPorEmail(email)
	if (!usuario) return null
	const coincide = await bcrypt.compare(password, usuario.password)
	return coincide ? usuario : null
}
