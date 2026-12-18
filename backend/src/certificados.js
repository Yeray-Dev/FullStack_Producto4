/*
 * Prompts (IA: Claude, Anthropic) Yeray
 * 1. "¿Cómo aviso con un mensaje claro y el comando de openssl si faltan los certificados al arrancar el servidor?"
 */
/**
 * @file Carga los certificados HTTPS antes de conectar con nada más.
 * Si faltan, termina con un mensaje que explica cómo generarlos.
 */
import fs from "node:fs"

const rutaClave = process.env.SSL_KEY_PATH
const rutaCert = process.env.SSL_CERT_PATH

const existe = (ruta) => Boolean(ruta) && fs.existsSync(ruta)

if (!existe(rutaClave) || !existe(rutaCert)) {
	console.error(`
No se encuentran los certificados HTTPS.
  SSL_KEY_PATH  = ${rutaClave ?? "(sin definir)"}  ${existe(rutaClave) ? "ok" : "NO existe"}
  SSL_CERT_PATH = ${rutaCert ?? "(sin definir)"}  ${existe(rutaCert) ? "ok" : "NO existe"}

Genéralos en la raíz del proyecto (certificado autofirmado):
  mkdir -p certs && openssl req -x509 -newkey rsa:2048 -nodes \\
    -keyout certs/server.key -out certs/server.crt -days 365 \\
    -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
y revisa las dos rutas en .env (ver README, apartado "Certificados").
`)
	process.exit(1)
}

export const CERTIFICADOS = {
	key: fs.readFileSync(rutaClave),
	cert: fs.readFileSync(rutaCert)
}
