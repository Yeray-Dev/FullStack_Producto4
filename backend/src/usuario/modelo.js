/*
 * Prompts (IA: Claude, Anthropic) Marc
 * 1. "¿Cómo defino un esquema de Mongoose con validaciones, enum de rol y un índice único por email?"
 * 2. "¿Cómo uso un hook pre('save') para cifrar la contraseña con bcrypt solo cuando cambia?"
 */
import mongoose from "mongoose"
import { Intercambio } from "../intercambio/modelo.js"
import { auditoria } from "../plugins/auditoria.js"
import bcrypt from "bcryptjs"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const IDIOMAS = ["de", "ca", "es", "fr", "en", "it", "ja", "pt"]
const COSTE_HASH = 10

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
usuarioSchema.plugin(auditoria)

// Cifra la contraseña antes de guardar.
usuarioSchema.pre("save", async function () {
	if (!this.isModified("password")) return
	this.password = await bcrypt.hash(this.password, COSTE_HASH)
})

// Cifra la contraseña al actualizar con findOneAndUpdate.
usuarioSchema.pre("findOneAndUpdate", async function () {
	const cambios = this.getUpdate()
	if (!cambios?.password) return
	cambios.password = await bcrypt.hash(cambios.password, COSTE_HASH)
})

usuarioSchema.pre("save", async function () {
	if (this.isNew || !this.isModified("email")) return
	const anterior = await this.constructor.findById(this._id).lean()
	this.$locals.emailAnterior = anterior?.email
})

usuarioSchema.post("save", async function (usuario) {
	const { emailAnterior } = usuario.$locals
	if (!emailAnterior) return
	await Intercambio.updateMany({ email: emailAnterior }, { email: usuario.email })
	usuario.$locals.emailAnterior = null
})

usuarioSchema.post("findOneAndDelete", async function (usuario) {
	if (!usuario) return
	await Intercambio.deleteMany({ email: usuario.email })
	await Intercambio.updateMany({ seleccionadoPor: usuario._id }, { $pull: { seleccionadoPor: usuario._id } })
})

export const Usuario = mongoose.model("Usuario", usuarioSchema)
