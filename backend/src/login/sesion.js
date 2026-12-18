/*
 * Prompts (IA: Claude, Anthropic) Shiny
 * 1. "¿Cómo configuro express-session con cookie HttpOnly, sameSite y secure, guardando las sesiones en MongoDB con connect-mongo?"
 * 2. "¿Qué duración y opciones de cookie son razonables para una sesión de servidor?"
 */
/**
 * @file Configura la sesion del servidor.
 */

import session from "express-session"
import MongoStore from "connect-mongo"
import mongoose from "mongoose"
import "../db/connection.js"

const DOS_HORAS = 1000 * 60 * 60 * 2

export const sesion = session({
	name: "tandem.sid",
	secret: process.env.SESSION_SECRET,
	resave: false,
	saveUninitialized: false,
	store: MongoStore.create({
		client: mongoose.connection.getClient(),
		dbName: process.env.MONGODB_DB || "tandem",
		collectionName: "sesiones"
	}),
	cookie: {
		httpOnly: true,
		sameSite: "lax",
		secure: process.env.NODE_ENV === "production",
		maxAge: DOS_HORAS
	}
})
