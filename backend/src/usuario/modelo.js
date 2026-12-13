import mongoose from "mongoose"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const IDIOMAS = ["de", "ca", "es", "fr", "en", "it", "ja", "pt"]

const hoy = () => new Date().toISOString().slice(0, 10)

const usuarioSchema = new mongoose.Schema({
	name: {
		type: String,
		required: [true, "El nombre es obligatorio."],
		trim: true
	},
	email: {
		type: String,
		required: [true, "El email es obligatorio."],
		trim: true,
		lowercase: true,
		match: [EMAIL, "El email no es válido."]
	},
	password: {
		type: String,
		required: [true, "La contraseña es obligatoria."],
		minLength: [8, "La contraseña debe tener al menos 8 caracteres."],
		select: false
	},
	faculty: {
		type: String,
		required: [true, "La facultad es obligatoria."],
		trim: true
	},
	nativeLanguage: {
		type: String,
		required: [true, "El idioma nativo es obligatorio."],
		lowercase: true,
		enum: { values: IDIOMAS, message: "El idioma nativo no es válido." }
	},
	role: {
		type: String,
		enum: { values: ["STUDENT", "ADMIN"], message: "El rol no es válido." },
		default: "STUDENT"
	},
	createdAt: {
		type: String,
		match: [FECHA, "La fecha debe tener el formato AAAA-MM-DD."],
		default: hoy,
		immutable: true
	}
}, { collection: "usuarios", versionKey: false })

usuarioSchema.index({ email: 1 }, { unique: true })
usuarioSchema.index({ createdAt: -1 })

export const Usuario = mongoose.model("Usuario", usuarioSchema)