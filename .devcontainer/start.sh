# Prompts (IA: Claude, Anthropic) Yeray
# 1. "¿Cómo arranca Codespaces el servidor al conectar y cómo paso secretos sin escribirlos en el repo?"
# 2. "¿Cómo uso MongoDB Atlas desde Codespaces si las IP cambian?"
#!/usr/bin/env bash
# Arranque de Tándem en Codespaces: genera certificados si faltan y lanza el servidor.
set -e
cd "$(dirname "$0")/.."   # siempre desde la raíz: index.js busca ./frontend con process.cwd()

# Si ya hay un servidor escuchando en el 4000, no lanzar otro
if (exec 3<>/dev/tcp/127.0.0.1/4000) 2>/dev/null; then
  echo "Tándem ya está en marcha en el puerto 4000"
  exit 0
fi

: "${P4_MONGODB_URI:?Falta el secreto P4_MONGODB_URI de Codespaces}"
: "${P4_SESSION_SECRET:?Falta el secreto P4_SESSION_SECRET de Codespaces}"

# Mismo comando que documenta el README (certificado autofirmado, CN=localhost)
if [ ! -f certs/server.key ]; then
  mkdir -p certs && openssl req -x509 -newkey rsa:2048 -nodes \
    -keyout certs/server.key \
    -out certs/server.crt \
    -days 365 \
    -subj "/CN=localhost" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
fi

export MONGODB_URI="$P4_MONGODB_URI"
export SESSION_SECRET="$P4_SESSION_SECRET"
exec node backend/src/index.js
