/*
 * Prompts (IA: Claude, Anthropic) Yeray
 * 1. "¿Cómo mapeo los valores del front ('in-person') a los enums de GraphQL (IN_PERSON) sin duplicar tablas?"
 * 2. "¿Cómo invierto un objeto de equivalencias para convertir en los dos sentidos sin escribirlo dos veces?"
 */
const IDIOMA = {
	"de" : "DE",
	"ca" : "CA",
	"es" : "ES",
	"fr" : "FR",
	"en" : "EN",
	"it" : "IT",
	"ja" : "JA",
	"pt" : "PT"
}

const IDIOMA_INVERSA = invertir(IDIOMA)

const NIVEL = {
	"A1" : "A1",
	"A2" : "A2",
	"B1" : "B1",
	"B2" : "B2",
	"C1" : "C1",
	"C2" : "C2",
	"nt" : "NT"
}

const NIVEL_INVERSA = invertir(NIVEL)

const MODALIDAD = {
	"in-person" : "IN_PERSON",
	"online" : "ONLINE",
	"both" : "BOTH"
}


const MODALIDAD_INVERSA = invertir(MODALIDAD)

const TIPO = {
	"offer" : "OFFER",
	"request" : "REQUEST"
}

const TIPO_INVERSA = invertir(TIPO)

const ROL = {
	"student" : "STUDENT",
	"admin" : "ADMIN"
}

const ROL_INVERSA = invertir(ROL)

function invertir(tabla){
	const INVERSA = Object.fromEntries(
		Object.entries(tabla).map(([clave, valor]) => [valor, clave])
	)
	return INVERSA
}



export function intercambioAServidor(intercambio) {
	return {
		...intercambio,
		tipo: TIPO[intercambio.tipo] ?? intercambio.tipo,
		idioma: IDIOMA[intercambio.idioma] ?? intercambio.idioma,
		aCambioDe: IDIOMA[intercambio.aCambioDe] ?? intercambio.aCambioDe,
		nivel: NIVEL[intercambio.nivel] ?? intercambio.nivel,
		modalidad: MODALIDAD[intercambio.modalidad] ?? intercambio.modalidad
	}
}

export function intercambioDesdeServidor(intercambio) {
	return {
		...intercambio,
		tipo: TIPO_INVERSA[intercambio.tipo] ?? intercambio.tipo,
		idioma: IDIOMA_INVERSA[intercambio.idioma] ?? intercambio.idioma,
		aCambioDe: IDIOMA_INVERSA[intercambio.aCambioDe] ?? intercambio.aCambioDe,
		nivel: NIVEL_INVERSA[intercambio.nivel] ?? intercambio.nivel,
		modalidad: MODALIDAD_INVERSA[intercambio.modalidad] ?? intercambio.modalidad
	}
}

export function usuarioAServidor(usuario) {
	return { ...usuario, role: ROL[usuario.role] ?? usuario.role }
}

export function usuarioDesdeServidor(usuario) {
	return { ...usuario, role: ROL_INVERSA[usuario.role] ?? usuario.role }
}
