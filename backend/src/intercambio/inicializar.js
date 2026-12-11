/**
 * @file Prepara la colección de intercambios al arrancar.
 * Aplica el validador de MongoDB para que no entren documentos mal
 * formados, crea los índices que necesitan las consultas del módulo
 * y siembra los datos de ejemplo si la colección está vacía.
 */
import { db } from "../db/connection.js"
import { sembrarIntercambios } from "./semilla.js"

const IDIOMAS = ["DE", "CA", "ES", "FR", "EN", "IT", "JA", "PT"]

const validador = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "titulo", "email", "fecha", "descripcion", "tipo",
      "idioma", "nivel", "aCambioDe", "modalidad",
      "disponibilidad", "seleccionado",
    ],
    properties: {
      titulo: { bsonType: "string", minLength: 1 },
      email: { bsonType: "string", minLength: 1 },
      fecha: { bsonType: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      descripcion: { bsonType: "string", minLength: 1, maxLength: 500 },
      tipo: { enum: ["OFFER", "REQUEST"] },
      idioma: { enum: IDIOMAS },
      nivel: { enum: ["A1", "A2", "B1", "B2", "C1", "C2", "NT"] },
      aCambioDe: { enum: IDIOMAS },
      modalidad: { enum: ["IN_PERSON", "ONLINE", "BOTH"] },
      disponibilidad: { bsonType: "string", minLength: 1 },
      seleccionado: { bsonType: "bool" },
    },
  },
}

/**
 * Aplica el validador, crea los índices y siembra los datos iniciales.
 * Si la colección no existe todavía, la crea con el validador.
 * createIndex es idempotente: si el índice ya está, no hace nada.
 * @returns {Promise<void>}
 */
export async function inicializarIntercambios() {
  const existe = await db.listCollections({ name: "intercambios" }).toArray()

  if (existe.length === 0) {
    await db.createCollection("intercambios", { validator: validador })
  } else {
    await db.command({ collMod: "intercambios", validator: validador })
  }

  const coleccion = db.collection("intercambios")

  // Para la lista completa, ordenada por fecha.
  await coleccion.createIndex({ fecha: -1 })

  // Para los seleccionados: primero el filtro, luego el orden (regla ESR).
  await coleccion.createIndex({ seleccionado: 1, fecha: -1 })

  await sembrarIntercambios()
}