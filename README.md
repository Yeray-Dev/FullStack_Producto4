# Tándem

App web de intercambio de idiomas entre estudiantes (FP.450, Producto 4, DAW UOC). Un estudiante publica qué idioma ofrece y cuál busca, y puede marcar los intercambios que le interesan. Un administrador gestiona usuarios y ve estadísticas.

**Qué hay dentro**

- **Frontend**: HTML, CSS y JavaScript sin framework, con Bootstrap (`frontend/`).
- **Backend**: Node 22 (ESM), Express 5, Apollo Server (GraphQL) y MongoDB con Mongoose (`backend/`).
- **Un solo servidor HTTPS** (puerto 4000) que sirve a la vez la web, la API en `/graphql` y los avisos en tiempo real con Socket.io.
- **Sesión de servidor**: al iniciar sesión el servidor guarda al usuario (en MongoDB) y envía una cookie `httpOnly`. Hay dos roles: `STUDENT` y `ADMIN`.

## Ver la app (para quien corrige)

Hay dos formas. La más rápida es el Codespace ya desplegado (no hay que instalar nada).

### Opción 1: Codespace (nube)

1. Abre el enlace de la entrega: **`https://turbo-space-xylophone-974jjpxx79c7gqv-4000.app.github.dev/src/login.html`** (está en el documento de la entrega).
2. La primera vez GitHub puede mostrar un aviso con un botón **Continue**: púlsalo.
3. Entra con un usuario de prueba (ver más abajo).

Si el enlace no responde, es que el Codespace está parado (se detiene tras un rato sin actividad). Ábrelo desde <https://github.com/codespaces>; el servidor se relanza solo al abrirlo. Tarda unos segundos.

### Opción 2: en local con Docker

Requisitos: Docker, Git y OpenSSL (en macOS ya viene).

```bash
git clone https://github.com/Yeray-Dev/FullStack_Producto4.git
cd FullStack_Producto4
git checkout develop              # o la rama que se indique en la entrega
cp .env.example .env              # y rellena los valores (ver «Variables de entorno»)
mkdir -p certs && openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout certs/server.key -out certs/server.crt -days 365 \
  -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
docker compose up --build
```

Cuando arranca bien, los logs muestran `Tándem en https://localhost ...`. Abre **<https://localhost/>**. El navegador avisará de que el certificado no es de confianza: es lo esperado (es autofirmado). Acepta el aviso para continuar.

| Comando | Qué hace |
|---|---|
| `docker compose up -d --build` | Levanta todo en segundo plano |
| `docker compose ps` | Estado de los servicios (Mongo debe estar `healthy`) |
| `docker compose logs api --tail 30` | Últimos logs de la API |
| `docker compose down` | Para y elimina los contenedores (los datos se conservan) |
| `docker compose down -v` | Igual, pero **borra también los datos de MongoDB** |

Si aparece el error `Document failed validation` en Mongo, viene de un volumen antiguo: `docker compose down -v` y volver a levantar.

## Usuarios de prueba

Se crean solos la primera vez (solo si la base está vacía). Todos tienen la contraseña `1234`. Es solo para datos de ejemplo.

| Email | Rol |
|---|---|
| `diego@uni.es` | `ADMIN` (gestiona usuarios y ve el total por idioma) |
| `aina@uni.es`, `j@uni.es`, `camille@uni.es`, `marco@uni.es`, `sofia@uni.es` | `STUDENT` |

## Variables de entorno

Se definen en `.env` (no se sube a Git; `.env.example` tiene las claves).

| Variable | Para qué sirve |
|---|---|
| `MONGO_USER`, `MONGO_PASSWORD` | Usuario y contraseña del MongoDB que crea Docker |
| `MONGODB_DB` | Nombre de la base de datos (`tandem_p4` en la entrega) |
| `SESSION_SECRET` | Secreto que firma la cookie de sesión. Largo y aleatorio: `openssl rand -hex 32` |
| `SSL_KEY_PATH`, `SSL_CERT_PATH` | Rutas de la clave y el certificado HTTPS. En Docker: `/app/certs/server.key` y `/app/certs/server.crt` |

`docker-compose.yml` construye la URI de Mongo (`MONGODB_URI`) con estas variables. Si faltan los certificados, el servidor se detiene con un mensaje que explica cómo generarlos.

## Certificados HTTPS

Certificado autofirmado para `localhost`. Cada persona genera el suyo (comando de arriba, desde la raíz del repo).

- `certs/` está en `.gitignore` y `.dockerignore`: la clave nunca se sube a Git ni a la imagen.
- Docker monta la carpeta en `/app/certs`, en solo lectura.

## Despliegue en GitHub Codespaces + MongoDB Atlas

La entrega corre en un Codespace con la base de datos en Atlas (plan gratuito). El archivo `.devcontainer/devcontainer.json` instala las dependencias y `.devcontainer/start.sh` arranca el servidor.

**Preparación (una vez por persona):**

1. En Atlas: un usuario de base de datos propio (contraseña solo con letras y números) y *Network Access* con `0.0.0.0/0` (las IP de Codespaces cambian). Sin eso, la conexión falla con un error TLS (`SSL alert number 80`).
2. En GitHub → *Settings → Codespaces → Secrets* (con acceso a este repositorio), dos secretos:
   - `P4_MONGODB_URI`: la cadena `mongodb+srv://USUARIO:CONTRASEÑA@cluster.../` de Atlas.
   - `P4_SESSION_SECRET`: salida de `openssl rand -hex 32`.

   Sin ellos, `start.sh` se detiene con «Falta el secreto…». Los secretos se inyectan al crear el Codespace: si se cambian, hay que reconstruirlo (*Codespaces: Rebuild Container*).
3. Crear el Codespace desde la rama que se entrega. El servidor arranca solo al abrirlo (`postAttachCommand`) y genera su propio certificado.
4. En la pestaña **Puertos**, el puerto `4000` debe estar en visibilidad **Público** y con protocolo **HTTPS** (se ajusta a mano: no se puede declarar en `devcontainer.json`).

**Enlace:** URL del puerto 4000 + `/src/login.html`. La API está en `/graphql`.

**Arranque manual** (si hubiera que relanzarlo; siempre desde la raíz, no con `npm start`, porque el servidor busca `./frontend` desde donde se lanza):

```bash
git pull            # para ejecutar el código más reciente de la rama
pkill -f "node backend/src/index.js"
bash .devcontainer/start.sh
```

**Limitaciones del Codespace:** se para tras 30 minutos de inactividad (ajustable hasta 240 en *Settings → Codespaces*) y tiene un máximo de 12 horas por sesión.

## Cómo funciona

### Sesión y roles

1. `mutation { login(input: { email, password }) { usuario { id name role } } }` comprueba la contraseña (guardada con bcrypt), crea la sesión y envía la cookie `tandem.sid`.
2. La sesión se guarda en MongoDB (colección `sesiones`, con `connect-mongo`) durante 2 horas y sobrevive a reinicios del servidor. La cookie es `httpOnly`, `sameSite=lax`, y `secure` solo con `NODE_ENV=production`.
3. El navegador reenvía la cookie solo; el frontend no maneja tokens.
4. `mutation { logout }` destruye la sesión. `query { yo { ... } }` devuelve el usuario actual.
5. En cada petición, `context.usuario = { id, role, email }` (o `null`). Los resolvers piden `exigirUsuario(contexto)` o `exigirPermiso(contexto, "intercambio:borrar", recurso)`; la tabla de permisos está en `backend/src/login/permisos.js`.
6. Errores: `UNAUTHENTICATED` (sin sesión o credenciales mal; el frontend redirige a `login.html`) y `FORBIDDEN` (sin permiso).

Reglas: un estudiante ve en *Intercambios* solo los suyos y solo borra los suyos; el administrador ve y borra todos, gestiona usuarios y consulta `intercambiosPorIdioma`. Cualquier usuario con sesión puede listar usuarios (el dashboard necesita los nombres de los autores), pero solo el administrador puede crear, editar o borrar.

### Frontend: fetch, caché y optimización

- Ninguna página llama a `fetch` directamente: usan `frontend/js/almacenaje.js`, que usa `graphqlRequest` (`frontend/js/graphql.js`).
- `graphqlRequest` envía la petición con tiempo máximo de 10 s y lanza `ErrorApi` con un `code` (`NETWORK_ERROR`, `TIMEOUT` o el del servidor).
- **Caché**: las lecturas se guardan en memoria 60 s. Cualquier mutation (y los avisos de Socket.io) vacía la caché.
- **Deduplicación**: si dos lecturas idénticas se piden a la vez, solo sale una petición y las dos reciben el resultado.
- La conversión entre valores del frontend y enums de GraphQL está en `frontend/js/conversion.js`.

### Tiempo real (Socket.io)

Socket.io comparte el servidor HTTPS y la cookie de sesión: sin sesión, la conexión se rechaza (`UNAUTHENTICATED`). Al conectar, el socket entra en las salas `user:<id>` (y `admin` si es ADMIN) y recibe `conectado { id, role }`. Eventos: `intercambio:nuevo` y `intercambio:borrado` (a todos) e `intercambio:seleccionado` (solo a las pestañas del propio usuario). El cliente (`frontend/js/tiempo-real.js`) vacía la caché de lecturas, muestra un aviso de Bootstrap y la página recarga su vista. Si se pierde la conexión, reintenta solo y al volver recarga los datos. El servidor revisa la sesión de cada socket cada 30 s y lo corta si se cerró la sesión o caducó. Código: `backend/src/socket.js` y `frontend/js/tiempo-real.js`. Pruebas: `backend/test/socket.test.js`.

## Pruebas

```bash
cd backend
npm install
SESSION_SECRET=prueba npm test
```

Las pruebas no necesitan MongoDB (usan una sesión en memoria): comprueban login, logout, roles, Socket.io y la caché del cliente.

## Estructura del proyecto

```
.devcontainer/        # Codespaces: devcontainer.json y start.sh
backend/
├── Dockerfile
├── package.json
├── test/             # pruebas (npm test)
└── src/
    ├── index.js          # punto de entrada: Express + Apollo + sesión + Socket.io
    ├── certificados.js   # carga los certificados o avisa de cómo generarlos
    ├── socket.js         # Socket.io: sesión, salas y eventos
    ├── db/               # conexión única a MongoDB (Mongoose)
    ├── usuario/          # typeDefs, resolvers, service, modelo
    ├── intercambio/      # igual
    └── login/            # login, logout, yo, sesión (connect-mongo), permisos y autorización
frontend/             # HTML, CSS y JS que sirve Express
docs/                 # contratos entre partes del equipo y UML
mockup/
docker-compose.yml
```

Cada carpeta de `backend/src/` es un dominio: `typeDefs.js` (esquema), `resolvers.js` (operaciones, sin hablar con Mongo) y `service.js` (acceso a datos). Para añadir uno nuevo, impórtalo en `index.js` y añádelo a `mergeTypeDefs` y `mergeResolvers`.

## Probar la API

```bash
curl --cacert certs/server.crt https://localhost/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ health }"}'
```

Respuesta esperada: `{"data":{"health":"ok"}}`. Para ver los datos con MongoDB Compass (solo en local): `mongodb://USUARIO:CONTRASEÑA@localhost:27017/?authSource=admin`.

## Entrega

La entrega consta de: este repositorio (rama `develop`), el Codespace en marcha, el vídeo de la demostración y el documento de la entrega (con los enlaces). El `.zip` incluye el código sin `node_modules`, `.env` ni `certs/`.

## Normas del grupo

- Ramas `feat/...` → pull request a `develop`, nunca directamente a `main`.
- Commits en **Conventional Commits** (`feat`, `fix`, `docs`, `chore`, `refactor`...). Ejemplo: `feat(usuario): añade consulta para listar usuarios`.
- `.env` y `certs/` nunca se suben a Git. Contraseñas y URI, nunca en el código.
- Para añadir un paquete sin instalar Node en local, desde la raíz: `docker run --rm -v "$PWD/backend":/app -w /app node:22-slim npm install <paquete>`; se suben `backend/package.json` y `backend/package-lock.json`.

## Notas útiles

- En GraphQL los ids de Mongo llegan como texto (`id`), nunca como `_id`.
- Las variables de usuario y contraseña de Mongo solo se aplican al crear el volumen por primera vez. Si las cambias: `docker compose down -v` y vuelve a levantar.
