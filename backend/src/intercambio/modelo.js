/*
 * Prompts (IA: Claude, Anthropic) Marc
 * 1. "¿Cómo diseño un esquema de Mongoose con referencia al autor, una lista de usuarios que seleccionan y los índices adecuados para mis consultas?"
 */
import mongoose from "mongoose"
import { auditoria } from "../plugins/auditoria.js"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const IDIOMAS = ["DE", "CA", "ES", "FR", "EN", "IT", "JA", "PT"]
const NIVELES = ["A1", "A2", "B1", "B2", "C1", "C2", "NT"]

const hoy = () => new Date().toISOString().slice(0, 10)

const intercambioSchema = new mongoose.Schema({
	titulo: {
		type: String,
		required: [true, "El título es obligatorio."],
		trim: true
	},
	email: {
		type: String,
		required: [true, "El email es obligatorio."],
		trim: true,
		lowercase: true,
		match: [EMAIL, "El email no es válido."]
	},
	fecha: {
		type: String,
		match: [FECHA, "La fecha debe tener el formato AAAA-MM-DD."],
		default: hoy
	},
	descripcion: {
		type: String,
		required: [true, "La descripción es obligatoria."],
		trim: true,
		maxLength: [500, "La descripción no puede superar los 500 caracteres."]
	},
	tipo: {
		type: String,
		required: [true, "El tipo es obligatorio."],
		enum: { values: ["OFFER", "REQUEST"], message: "El tipo no es válido." }
	},
	idioma: {
		type: String,
		required: [true, "El idioma es obligatorio."],
		enum: { values: IDIOMAS, message: "El idioma no es válido." }
	},
	nivel: {
		type: String,
		required: [true, "El nivel es obligatorio."],
		enum: { values: NIVELES, message: "El nivel no es válido." }
	},
	aCambioDe: {
		type: String,
		required: [true, "El idioma a cambio es obligatorio."],
		enum: { values: IDIOMAS, message: "El idioma a cambio no es válido." },
		validate: {
			validator: function (valor) {
				return valor !== this.idioma
			},
			message: "El idioma y el idioma a cambio no pueden ser el mismo."
		}
	},
	modalidad: {
		type: String,
		required: [true, "La modalidad es obligatoria."],
		enum: { values: ["IN_PERSON", "ONLINE", "BOTH"], message: "La modalidad no es válida." }
	},
	disponibilidad: {
		type: String,
		required: [true, "La disponibilidad es obligatoria."],
		trim: true
	},
	seleccionadoPor: [{
		type: mongoose.Schema.Types.ObjectId,
		ref: "Usuario"
	}]
}, { collection: "intercambios", versionKey: false })

intercambioSchema.virtual("autor", {
	ref: "Usuario",
	localField: "email",
	foreignField: "email",
	justOne: true
})

intercambioSchema.index({ fecha: -1 })
intercambioSchema.index({ email: 1, fecha: -1 })
intercambioSchema.index({ seleccionadoPor: 1, fecha: -1 })
intercambioSchema.plugin(auditoria)

export const Intercambio = mongoose.model("Intercambio", intercambioSchema)
