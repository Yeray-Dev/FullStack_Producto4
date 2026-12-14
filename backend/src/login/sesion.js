/**
 * @file Configura la sesion del servidor.
 * La cookie solo lleva un identificador. Los datos se guardan en Mongo.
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
