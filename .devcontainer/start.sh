#!/usr/bin/env bash
# Arranque de Tándem en Codespaces: genera certificados si faltan y lanza el servidor.
set -e
cd "$(dirname "$0")/.."   # siempre desde la raíz: index.js busca ./frontend con process.cwd()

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
export JWT_SECRET="$SESSION_SECRET"   # alias temporal, como en docker-compose.yml
exec node backend/src/index.js
