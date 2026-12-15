export class ErrorApi extends Error {
	constructor(mensaje, code, extensions = {}) {
		super(mensaje)
		this.name = "ErrorApi"
		this.code = code
		this.extensions = extensions 
	}
}



export async function graphqlRequest(query, variables) {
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
		if (error.name === "TimeoutError" || error.name === "AbortError")
			throw new ErrorApi("Superado el tiempo de espera.", "TIMEOUT")
		throw new ErrorApi("No se ha podido conectar con el servidor.", "NETWORK_ERROR")
	}

	try{
		cuerpo = await respuesta.json()
	} catch {
		throw new ErrorApi("La respuesta del servidor no es valida.", "NETWORK_ERROR")
	}
	
	if (cuerpo.errors?.length) {
		const error = cuerpo.errors[0]
		const code = error.extensions?.code
		if (code === "NO_AUTENTICADO" && window.location.pathname !== "/src/login.html")
			window.location.href = "/src/login.html"

		throw new ErrorApi(error.message, code ?? "GRAPHQL_ERROR", error.extensions)
	}
	
	if (!respuesta.ok)
		throw new ErrorApi(`Error HTTP ${respuesta.status}.`, "NETWORK_ERROR")

	return cuerpo.data
}

