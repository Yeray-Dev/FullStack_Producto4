/*
 * Prompts (IA: Claude, Anthropic) Marc
 * 1. "¿Cómo inserto datos de ejemplo solo si la colección está vacía y, en usuarios, con la contraseña cifrada?"
 */
/**
 * @file Datos iniciales de usuarios, portados del Producto 2.
 * Solo se insertan si la colección está vacía.
 * Las contraseñas se guardan cifradas, igual que en un alta normal.
 */
import bcrypt from "bcryptjs"
import { Usuario } from "./modelo.js"

const USUARIOS = [
	{ name: "Jonas Keller", email: "j@uni.es", faculty: "Ingeniería Industrial", nativeLanguage: "de", role: "STUDENT", createdAt: "2026-09-22" },
	{ name: "Aina Puig", email: "aina@uni.es", faculty: "Filología", nativeLanguage: "ca", role: "STUDENT", createdAt: "2026-09-18" },
	{ name: "Camille Durand", email: "camille@uni.es", faculty: "Bellas Artes", nativeLanguage: "fr", role: "STUDENT", createdAt: "2026-09-15" },
	{ name: "Diego Ruiz", email: "diego@uni.es", faculty: "Informática", nativeLanguage: "es", role: "ADMIN", createdAt: "2026-09-03" },
	{ name: "Marco Rossi", email: "marco@uni.es", faculty: "Historia", nativeLanguage: "it", role: "STUDENT", createdAt: "2026-09-10" },
	{ name: "Sofía Martín", email: "sofia@uni.es", faculty: "Turismo", nativeLanguage: "es", role: "STUDENT", createdAt: "2026-09-12" }
]
const PASSWORD_EJEMPLO = "1234"

/**
 * Inserta los usuarios de ejemplo si la colección está vacía.
 * No hace nada si ya hay datos, para no duplicar en cada arranque.
 * @returns {Promise<void>}
 */
export async function sembrarUsuarios() {
	if (await Usuario.exists({})) return

	const password = await bcrypt.hash(PASSWORD_EJEMPLO, 10)
	await Usuario.insertMany(USUARIOS.map(usuario => ({ ...usuario, password })))
}
