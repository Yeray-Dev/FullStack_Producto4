/**
 * @file Prepara la colección de usuarios al arrancar.
 * Aplica el validador de MongoDB, crea los índices y siembra los datos de ejemplo.
 */
import { db } from "../db/connection.js"
import { sembrarUsuarios } from "./semilla.js"

const validador = {
	$jsonSchema: {
		bsonType: "object",
		required: ["name", "email", "password", "faculty", "nativeLanguage", "role", "createdAt"],
		properties: {
			name: { bsonType: "string", minLength: 1 },
			email: { bsonType: "string", pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" },
			password: { bsonType: "string", pattern: "^\\$2[aby]\\$" },
			faculty: { bsonType: "string", minLength: 1 },
			nativeLanguage: { bsonType: "string", minLength: 1 },
			role: { enum: ["STUDENT", "ADMIN"] },
			createdAt: { bsonType: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" }
		}
	}
}

/**
 * Aplica el validador, crea los índices y siembra los datos iniciales.
 * Si la colección no existe todavía, la crea con el validador.
 * @returns {Promise<void>}
 */
export async function inicializarUsuarios() {
	const existe = await db.listCollections({ name: "usuarios" }).toArray()

	if (existe.length === 0)
		await db.createCollection("usuarios", { validator: validador })
	else
		await db.command({ collMod: "usuarios", validator: validador })

	const coleccion = db.collection("usuarios")
	await coleccion.createIndex({ email: 1 }, { unique: true })
	await coleccion.createIndex({ createdAt: -1 })

	await sembrarUsuarios()
}