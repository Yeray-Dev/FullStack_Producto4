/**
 * @file Conexión única a MongoDB con Mongoose.
 */
import mongoose from "mongoose"

const MONGODB_URI = process.env.MONGODB_URI
const MONGODB_NAME = process.env.MONGODB_DB || "tandem"

if (!MONGODB_URI)
	throw new Error("Falta la variable de entorno MONGODB_URI")

mongoose.connection.on("error", (error) => console.error("Error de MongoDB:", error.message))
mongoose.connection.on("disconnected", () => console.warn("MongoDB desconectado"))

await mongoose.connect(MONGODB_URI, {
	dbName: MONGODB_NAME,
	maxPoolSize: 10,
	serverSelectionTimeoutMS: 5000
})

/** Acceso directo al driver, solo para el código que aún no usa modelos. */
export const db = mongoose.connection.db
