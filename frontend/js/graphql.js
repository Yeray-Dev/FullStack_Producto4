
export async function graphqlRequest(query, variables) {
	const respuesta = await fetch("/graphql", {
		method: "POST",
		headers: {
			"Content-Type" : "application/json"
		},
		body : JSON.stringify({
			query,
			variables
		})
	})
	const cuerpo = await respuesta.json()
	return cuerpo.data
}

