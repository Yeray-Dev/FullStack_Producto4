/*
 * Prompts (IA: Claude, Anthropic) Yeray
 * 1. "¿Cómo distingo en fetch un fallo de red, un error HTTP y el array errors de GraphQL, y en qué orden los compruebo?"
 * 2. "¿Cómo pongo un timeout a un fetch y diferencio TimeoutError de AbortError?"
 * 3. "¿Cómo evito peticiones duplicadas simultáneas y cuándo invalido una caché en memoria tras una mutation?"
 */
export class ErrorApi extends Error {
	constructor(mensaje, code, extensions = {}) {
		super(mensaje)
		this.name = "ErrorApi"
		this.code = code
		this.extensions = extensions 
	}
}



async function enviar(query, variables) {
	let respuesta
	let cuerpo

	try {
		respuesta = await fetch("/graphql", {
		method: "POST",
		headers: {
			"Content-Type" : "application/json"
		},
		body : JSON.stringify({
			query,
			variables
		}),
		signal: AbortSignal.timeout(10000)
	})
	} catch(error) {
		// SAFARI nombra al error TimeoutError como AbortError.
		if (error.name === "TimeoutError" || error.name === "AbortError")
			throw new ErrorApi("Superado el tiempo de espera.", "TIMEOUT")
		throw new ErrorApi("No se ha podido conectar con el servidor.", "NETWORK_ERROR")
	}

	try{
		cuerpo = await respuesta.json()
	} catch (error){
		if (error.name === "TimeoutError" || error.name === "AbortError")
			throw new ErrorApi("Superado el tiempo de espera.", "TIMEOUT")
		throw new ErrorApi("La respuesta del servidor no es valida.", "NETWORK_ERROR")
	}
	
	if (cuerpo.errors?.length) {
		const error = cuerpo.errors[0]
		const code = error.extensions?.code
		// Se comprueba PATHNAME para que no entre en un bucle infinito si ya esta en login.
		if (code === "UNAUTHENTICATED" && window.location.pathname !== "/src/login.html")
			window.location.href = "/src/login.html"

		throw new ErrorApi(error.message, code ?? "GRAPHQL_ERROR", error.extensions)
	}
	
	if (!respuesta.ok)
		throw new ErrorApi(`Error HTTP ${respuesta.status}.`, "NETWORK_ERROR")

	return cuerpo.data
}


/* ---------- Caché en memoria y deduplicación (A-07) ---------- */

const VIDA_CACHE_MS = 60_000
// clave (query + variables) -> { promesa, caduca }. Se guarda la PROMESA, no el dato:
// así dos lecturas idénticas simultáneas comparten la misma petición en vuelo.
const cache = new Map()

const esMutation = (query) => /^\s*mutation\b/.test(query)

/** Vacía la caché. Se llama sola tras cada mutation y cuando el servidor avisa de cambios. */
export function invalidarCache() {
	cache.clear()
}

/**
 * Envía una query o mutation a /graphql.
 * - Lecturas: se guardan 60 s y las idénticas simultáneas reutilizan la misma petición.
 * - Mutations: nunca se cachean y vacían la caché (antes y después de enviarse).
 * - Los errores no se cachean.
 * @param {string} query - Documento GraphQL.
 * @param {Object} [variables] - Variables de la operación.
 * @returns {Promise<Object>} El campo `data` de la respuesta.
 * @throws {ErrorApi} Si falla la red, hay timeout o el servidor devuelve errores.
 */
export async function graphqlRequest(query, variables) {
	if (esMutation(query)) {
		invalidarCache()
		try {
			return await enviar(query, variables)
		} finally {
			invalidarCache()
		}
	}

	const clave = query + JSON.stringify(variables ?? null)
	const guardada = cache.get(clave)
	if (guardada && guardada.caduca > Date.now())
		return structuredClone(await guardada.promesa)

	const promesa = enviar(query, variables)
	cache.set(clave, { promesa, caduca: Date.now() + VIDA_CACHE_MS })
	try {
		return structuredClone(await promesa)
	} catch (error) {
		if (cache.get(clave)?.promesa === promesa)
			cache.delete(clave)
		throw error
	}
}
