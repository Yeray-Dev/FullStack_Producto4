/**
 * @file Socket.io sobre el mismo servidor HTTPS que Express y Apollo.
 * Solo conectan los usuarios con sesión: se reutiliza la cookie de sesión.
 * Evento del servidor al cliente:
 *   "intercambio:nuevo"  { id, titulo, idioma, tipo }  -> cuando alguien publica un intercambio
 * Otros módulos avisan con emitir(); si Socket.io no está montado (pruebas), no hace nada.
 */
import { Server } from "socket.io"

let io = null

/**
 * Monta Socket.io en el servidor HTTPS.
 * @param {import("node:https").Server} httpsServer - El servidor que ya escucha /graphql.
 * @param {Function} sesion - Middleware de express-session (el mismo que usa Express).
 * @returns {Server} La instancia de Socket.io.
 */
export function montarSocket(httpsServer, sesion) {
	io = new Server(httpsServer)
	io.engine.use(sesion)
	io.use((socket, next) => {
		if (socket.request.session?.usuario) return next()
		next(new Error("UNAUTHENTICATED"))
	})
	return io
}

/**
 * Envía un evento a todos los clientes conectados.
 * @param {string} evento - Nombre del evento.
 * @param {Object} datos - Contenido.
 */
export function emitir(evento, datos) {
	io?.emit(evento, datos)
}
