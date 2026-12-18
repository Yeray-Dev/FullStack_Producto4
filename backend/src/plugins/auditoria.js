/*
 * Prompts (IA: Claude, Anthropic) Marc
 * 1. "¿Cómo escribo un plugin de Mongoose reutilizable que registre las operaciones con hooks pre y post?"
 */
import mongoose from "mongoose"

const DIAS_90 = 60 * 60 * 24 * 90

const auditoriaSchema = new mongoose.Schema({
	modelo: { type: String, required: true },
	documento: { type: mongoose.Schema.Types.ObjectId, required: true },
	accion: { type: String, enum: ["CREAR", "MODIFICAR", "BORRAR"], required: true },
	fecha: { type: Date, default: Date.now, expires: DIAS_90 }
}, { collection: "auditoria", versionKey: false })

export const Auditoria = mongoose.model("Auditoria", auditoriaSchema)

async function registrar(modelo, documento, accion) {
	try {
		await Auditoria.create({ modelo, documento, accion })
	} catch (error) {
		console.error("No se pudo registrar la auditoría:", error.message)
	}
}

export function auditoria(schema) {
	schema.pre("save", function () {
		this.$locals.accion = this.isNew ? "CREAR" : "MODIFICAR"
	})

	schema.post("save", async function (doc) {
		await registrar(doc.constructor.modelName, doc._id, doc.$locals.accion)
	})

	schema.post("findOneAndUpdate", async function (doc) {
		if (doc) await registrar(this.model.modelName, doc._id, "MODIFICAR")
	})

	schema.post("findOneAndDelete", async function (doc) {
		if (doc) await registrar(this.model.modelName, doc._id, "BORRAR")
	})
}
