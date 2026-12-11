import { MongoClient } from "mongodb"


const MONGODB_URI = process.env.MONGODB_URI
const MONGODB_NAME = process.env.MONGODB_DB || "tandem"


if (!MONGODB_URI)
	throw new Error("Falta la variable de entorno MONGODB_URI")


const client = new MongoClient(MONGODB_URI)
await client.connect()
export const db = client.db(MONGODB_NAME)
await db.command({ ping: 1 })
