/*
 * Prompts (IA: Claude, Anthropic) Laura 
 * 1. "¿Cómo comparto la sesión de express-session con el handshake de Socket.io para rechazar conexiones sin sesión?"
 * 2. "¿Cómo organizo salas por usuario y por rol para no emitir los eventos a todos?"
 * 3. "¿Cómo emito eventos desde los resolvers sin acoplar los módulos a index.js?"
 */
import { Server } from "socket.io"

const COMPROBAR_SESION_MS = 30_000

let io = null

/** Nombre de la sala de un usuario (todas sus pestañas). */
export const salaUsuario = (id) => `user:${id}`

/**
 * Monta Socket.io en el servidor HTTPS.
 * @param {import("node:https").Server} httpsServer - El servidor que ya escucha /graphql.
 * @param {Function} sesion - Middleware de express-session (el mismo que usa Express).
 * @param {{ comprobarCadaMs?: number }} [opciones] - Cada cuánto se revalida la sesión (pruebas).
 * @returns {Server} La instancia de Socket.io.
 */
export function montarSocket(httpsServer, sesion, { comprobarCadaMs = COMPROBAR_SESION_MS } = {}) {
	io = new Server(httpsServer)
	io.engine.use(sesion)

	io.use((socket, next) => {
		const usuario = socket.request.session?.usuario
		if (!usuario) return next(new Error("UNAUTHENTICATED"))
		socket.data.usuario = usuario
		next()
	})

	io.on("connection", (socket) => {
		const { id, role } = socket.data.usuario
		socket.join(salaUsuario(id))
		if (role === "ADMIN") socket.join("admin")
		socket.emit("conectado", { id, role })

		// El handshake solo mira la sesión una vez: si el usuario hace logout o la sesión
		// caduca (2 h), se corta el socket. Sin esto seguiría recibiendo avisos.
		const vigilante = setInterval(() => {
			socket.request.session.reload((error) => {
				if (error || !socket.request.session?.usuario) socket.disconnect(true)
			})
		}, comprobarCadaMs)
		vigilante.unref()
		socket.on("disconnect", () => clearInterval(vigilante))
	})

	return io
}

/**
 * Envía un evento a los clientes conectados.
 * @param {string} evento - Nombre del evento.
 * @param {Object} datos - Contenido.
 * @param {string} [sala] - Si se indica, solo esa sala (p. ej. salaUsuario(id) o "admin").
 */
export function emitir(evento, datos, sala) {
	if (!io) return
	const destino = sala ? io.to(sala) : io
	destino.emit(evento, datos)
}
