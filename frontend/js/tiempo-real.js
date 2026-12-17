/**
 * @file Avisos en tiempo real con Socket.io (cliente).
 * El servidor emite "intercambio:nuevo" cuando alguien publica. Aquí se vacía la
 * caché del cliente y se muestra un aviso con un botón para recargar la lista.
 * Si la librería de Socket.io no está cargada, no hace nada.
 */
import { invalidarCache } from "./graphql.js"

/**
 * Se conecta al servidor y avisa de los intercambios nuevos.
 * @param {HTMLElement} contenedor - Elemento donde se inserta el aviso.
 * @param {Function} alRecargar - Se ejecuta al pulsar "Actualizar".
 */
export function escucharIntercambiosNuevos(contenedor, alRecargar) {
	if (typeof window.io !== "function") return

	const socket = window.io()
	socket.on("intercambio:nuevo", (intercambio) => {
		invalidarCache()
		const aviso = document.createElement("div")
		aviso.className = "alert alert-info d-flex justify-content-between align-items-center"
		aviso.setAttribute("role", "status")

		const texto = document.createElement("span")
		texto.textContent = `Nuevo intercambio publicado: ${intercambio.titulo}`

		const boton = document.createElement("button")
		boton.type = "button"
		boton.className = "btn btn-sm btn-primary"
		boton.textContent = "Actualizar"
		boton.addEventListener("click", () => { aviso.remove(); alRecargar() })

		aviso.append(texto, boton)
		contenedor.prepend(aviso)
	})
}
