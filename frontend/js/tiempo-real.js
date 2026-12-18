/*
 * Prompts (IA: Claude, Anthropic) Laura
 * 1. "¿Cómo gestiono connect, disconnect y reconexión en socket.io-client y recargo los datos al reconectar?"
 * 2. "¿Cuándo invalido la caché de lecturas al recibir un evento del servidor?"
 */
/**
 * @file Avisos en tiempo real con Socket.io (cliente).
 *
 * Flujo: el servidor emite un evento -> aquí se vacía la caché de lecturas
 * (invalidarCache) -> se llama a alCambio() para que la página recargue su vista
 * -> si el cambio lo hizo otro usuario, se muestra un aviso.
 * Sin esta invalidación, graphqlRequest serviría datos de hasta 60 s de antigüedad.
 *
 * Conexión: connect / disconnect / connect_error equivalen a onopen / onclose / onerror.
 * Socket.io reintenta solo; al reconectar se recargan los datos por si se perdió algún evento.
 * Si el servidor corta el socket (sesión cerrada o caducada), no se reintenta: se avisa.
 */
import { invalidarCache } from "./graphql.js"

const EVENTOS = ["intercambio:nuevo", "intercambio:borrado", "intercambio:seleccionado"]

// Texto del aviso para los cambios de otros usuarios. La selección es personal: sin aviso.
const TEXTOS = {
	"intercambio:nuevo": (datos) => `Nuevo intercambio publicado: ${datos.titulo}`,
	"intercambio:borrado": () => "Se ha borrado un intercambio."
}

let zonaAvisos = null

function zona() {
	if (!zonaAvisos) {
		zonaAvisos = document.createElement("div")
		zonaAvisos.className = "position-fixed bottom-0 end-0 p-3 d-flex flex-column gap-2"
		zonaAvisos.style.zIndex = "1080"
		zonaAvisos.setAttribute("aria-live", "polite")
		document.body.append(zonaAvisos)
	}
	return zonaAvisos
}

function quitarAviso(clave) {
	zonaAvisos?.querySelector(`[data-clave="${clave}"]`)?.remove()
}

/**
 * Muestra un aviso de Bootstrap abajo a la derecha.
 * @param {string} texto - Mensaje (se inserta como texto, nunca como HTML).
 * @param {{ tipo?: string, clave?: string, ms?: number, enlace?: { texto: string, href: string } }} [opciones]
 *   `clave` sustituye al aviso anterior con la misma clave; `ms: 0` lo deja fijo.
 */
function avisar(texto, { tipo = "info", clave = null, ms = 5000, enlace = null } = {}) {
	if (clave) quitarAviso(clave)
	const aviso = document.createElement("div")
	aviso.className = `alert alert-${tipo} alert-dismissible shadow-sm mb-0`
	aviso.setAttribute("role", tipo === "info" || tipo === "success" ? "status" : "alert")
	if (clave) aviso.dataset.clave = clave

	const mensaje = document.createElement("span")
	mensaje.textContent = texto
	aviso.append(mensaje)

	if (enlace) {
		const a = document.createElement("a")
		a.href = enlace.href
		a.className = "alert-link ms-2"
		a.textContent = enlace.texto
		aviso.append(a)
	}

	const cerrar = document.createElement("button")
	cerrar.type = "button"
	cerrar.className = "btn-close"
	cerrar.setAttribute("aria-label", "Cerrar")
	cerrar.addEventListener("click", () => aviso.remove())
	aviso.append(cerrar)

	zona().append(aviso)
	if (ms) setTimeout(() => aviso.remove(), ms)
}

/** Carga la librería desde el propio servidor si la página no la trae ya. */
function cargarLibreria() {
	if (typeof window.io === "function") return Promise.resolve()
	return new Promise((resolve, reject) => {
		const script = document.createElement("script")
		script.src = "/socket.io/socket.io.js"
		script.onload = resolve
		script.onerror = () => reject(new Error("No se pudo cargar socket.io.js"))
		document.head.append(script)
	})
}

const sesionCerrada = () =>
	avisar("Tu sesión ha caducado o se ha cerrado.", {
		tipo: "danger", clave: "conexion", ms: 0,
		enlace: { texto: "Iniciar sesión", href: "./login.html" }
	})

/**
 * Conecta con el servidor y avisa a la página de cada cambio.
 * @param {{ alCambio: (evento: string, datos: Object, yo: ({id: string, role: string}|null)) => (void|Promise<void>) }} opciones
 *   alCambio se ejecuta con la caché ya vaciada. `evento` puede ser también "reconectado".
 *   `datos.por` es el id de quien hizo el cambio; `yo` es el usuario de esta sesión.
 * @returns {Promise<Object|null>} El socket, o null si no se pudo cargar la librería.
 */
export async function iniciarTiempoReal({ alCambio }) {
	try {
		await cargarLibreria()
	} catch (error) {
		console.error(error)
		return null
	}

	const socket = window.io()
	let yo = null
	let primeraConexion = true

	const refrescar = async (evento, datos) => {
		invalidarCache()
		try {
			await alCambio(evento, datos, yo)
		} catch (error) {
			console.error(error)
		}
	}

	socket.on("connect", () => {
		quitarAviso("conexion")
		if (!primeraConexion) {
			avisar("Conexión recuperada.", { tipo: "success", ms: 3000 })
			refrescar("reconectado", {})
		}
		primeraConexion = false
	})

	socket.on("conectado", (datos) => { yo = datos })

	socket.on("disconnect", (motivo) => {
		if (motivo === "io client disconnect") return
		if (motivo === "io server disconnect") return sesionCerrada()
		avisar("Sin conexión en tiempo real. Reintentando…", { tipo: "warning", clave: "conexion", ms: 0 })
	})

	socket.on("connect_error", (error) => {
		if (error.message === "UNAUTHENTICATED") {
			socket.disconnect()
			return sesionCerrada()
		}
		avisar("Sin conexión en tiempo real. Reintentando…", { tipo: "warning", clave: "conexion", ms: 0 })
	})

	for (const evento of EVENTOS) {
		socket.on(evento, (datos) => {
			if (datos.por !== yo?.id && TEXTOS[evento]) avisar(TEXTOS[evento](datos))
			refrescar(evento, datos)
		})
	}

	return socket
}
