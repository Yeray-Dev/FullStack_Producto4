# Tándem

App de intercambio de idiomas. **Frontend** en HTML, CSS y JavaScript con Bootstrap, y **backend** con ExpressJS + GraphQL (Apollo Server) + MongoDB (driver nativo, sin Mongoose). Express sirve las dos partes. Todo el entorno corre en Docker, así que no hace falta instalar Node ni MongoDB en local.

## Requisitos

- Docker 
- Git
- OpenSSL (en macOS ya viene LibreSSL), para generar los certificados
- Postman 

## Arranque

```bash
git clone <url-del-repo>
cd <carpeta-del-repo>
cp .env.example .env
# Genera los certificados (ver «Certificados HTTPS»)
docker compose up --build
```

Antes de levantar los contenedores, rellena `.env` y genera los certificados.

Cuando todo va bien, los logs de la API muestran:

```
API en http://localhost/graphql
```

El frontend está en `http://localhost/`.

Comandos útiles:

| Comando | Qué hace |
|---|---|
| `docker compose up -d --build` | Levanta todo en segundo plano |
| `docker compose ps` | Estado de los servicios (Mongo debe estar `healthy`) |
| `docker compose logs api --tail 30` | Últimos logs de la API |
| `docker compose down` | Para y elimina los contenedores (los datos se conservan) |
| `docker compose down -v` | Igual, pero **borra también los datos de MongoDB** |

`backend/src/` y `frontend/` están montados como volúmenes, y la API se reinicia sola al guardar un archivo del backend.

## Certificados HTTPS

Certificado autofirmado para `localhost`. Cada persona genera el suyo, con este comando **desde la raíz del repo**:

```bash
mkdir -p certs && openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout certs/server.key \
  -out certs/server.crt \
  -days 365 \
  -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

- No hace preguntas, así que puede ejecutarse en una pipeline. Si se repite, sobrescribe los archivos.
- `certs/` está en `.gitignore` y `.dockerignore`: la clave **nunca** se sube a Git ni se copia en la imagen.
- Docker monta la carpeta en `/app/certs`, en solo lectura.
- Con HTTPS activo, el navegador avisará de que el certificado no es de confianza. Es lo esperado al ser autofirmado.

Por ahora el servidor sigue siendo HTTP; HTTPS se activa en el ticket A-04.

## Variables de entorno

Se definen en `.env` (que **no se sube a Git**). El archivo `.env.example` tiene las claves.

| Variable | Para qué sirve |
|---|---|
| `MONGO_USER` | Usuario administrador que crea el contenedor de MongoDB |
| `MONGO_PASSWORD` | Contraseña de ese usuario |
| `MONGODB_DB` | Nombre de la base de datos (por defecto `tandem`) |
| `SESSION_SECRET` | Secreto de la aplicación. `docker-compose.yml` lo pasa también a la API como `JWT_SECRET`, con la que hoy se firman los tokens del login. **Obligatorio**: usa un valor largo y aleatorio |
| `SSL_KEY_PATH` | Ruta de la clave privada dentro del contenedor: `/app/certs/server.key` |
| `SSL_CERT_PATH` | Ruta del certificado dentro del contenedor: `/app/certs/server.crt` |

Para generar un valor aleatorio: `openssl rand -hex 32`.

Dentro de Docker, `docker-compose.yml` construye la URI de conexión (`MONGODB_URI`) a partir de estas variables. La API la lee como `process.env.MONGODB_URI`.

### MongoDB Atlas (GitHub Codespaces)

El código es el mismo; solo cambia el valor de las variables. La entrega en la nube usa **GitHub Codespaces** con **MongoDB Atlas**, porque la importación de repositorios de CodeSandbox ya no está disponible (CodeSandbox retiró esa función en 2026).

Las variables se definen como secrets de Codespaces (GitHub → *Settings → Codespaces → Secrets*, con acceso a este repositorio). Se inyectan al crear el Codespace; si se cambian, hay que reconstruirlo (`F1` → *Codespaces: Rebuild Container*):

- `MONGODB_URI`: la URI **completa** `mongodb+srv://USUARIO:CONTRASEÑA@cluster.../` de Atlas.
- `MONGODB_DB`: el nombre de la base de datos (`tandem`).
- `JWT_SECRET`: la clave de firma de los tokens (larga y aleatoria; `openssl rand -hex 32`).

Arranque dentro del Codespace, sin Docker:

```bash
npm install
npm start
```

Después, en la pestaña **Puertos** hay que poner el puerto `4000` en visibilidad **Público**. La API queda en `https://<nombre-del-codespace>-4000.app.github.dev/graphql`.

Notas:

- Atlas debe permitir las conexiones desde el Codespace (*Network Access*: `0.0.0.0/0`, porque la IP cambia). Si no, la conexión falla con un error TLS (`SSL alert number 80`).
- Los secrets son **de cada cuenta** y no pasan a otros Codespaces ni a forks: quien abra su propio Codespace debe definir los suyos.
- Un Codespace se detiene por inactividad; el enlace público solo responde mientras está arrancado.

## Autenticación (login con JWT)

1. `mutation { login(input: { email, password }) { token usuario { id name role } } }` devuelve un token válido durante 2 horas.
2. Las peticiones que lo necesiten envían la cabecera `Authorization: Bearer <token>`.
3. En `backend/src/index.js`, el contexto de Apollo lee esa cabecera, verifica el token y deja el usuario en `contexto.usuario` (o `null` si no hay token válido).
4. Los resolvers protegen operaciones con las funciones de `backend/src/login/autorizacion.js`:
   - `exigirUsuario(contexto)`: exige sesión iniciada (error `NO_AUTENTICADO`, 401).
   - `exigirAdmin(contexto)`: exige además `role === "ADMIN"` (error `SIN_PERMISOS`, 403).

Usuarios de la semilla (se crean solo si la colección está vacía): por ejemplo `diego@uni.es` (`ADMIN`) o `aina@uni.es` (`STUDENT`), todos con la contraseña de ejemplo `1234`. Es solo para pruebas con datos de ejemplo.

## Probar la API

Con `curl`:

```bash
curl -X POST http://localhost/graphql \
	-H "Content-Type: application/json" \
	-d '{"query":"{ health }"}' \
	--cacert certs/server.crt
```

Respuesta esperada: `{"data":{"health":"ok"}}`.

Con Postman: petición `POST` a `http://localhost/graphql`, pestaña **Body → GraphQL**, y la consulta `{ health }`.

Para ver los datos de MongoDB con MongoDB Compass:
`mongodb://USUARIO:CONTRASEÑA@localhost:27017/?authSource=admin`

## Estructura del proyecto

```
backend/
├── Dockerfile
├── package.json
└── src/
frontend/             # HTML, CSS y JS que sirve Express
docs/
mockup/
docker-compose.yml
```

Dentro de `backend/src/`:

```
src/
├── index.js          # punto de entrada: Express + Apollo; une los dominios
├── db/
│   └── connection.js # conexión única a MongoDB; exporta `db`
├── usuario/
│   ├── typeDefs.js   # esquema GraphQL del dominio
│   ├── resolvers.js  # Query y Mutation
│   └── service.js    # acceso a MongoDB (equivalente a almacenaje.js)
├── intercambio/      # misma estructura
└── login/            # misma estructura, más autorizacion.js (exigirUsuario / exigirAdmin)
```

Cada carpeta es un **dominio**: un tema del negocio con sus datos y reglas. Cada persona trabaja en la suya.

### Qué lleva cada dominio

- `typeDefs.js` exporta `typeDefs`: un string con sus tipos y su propio `type Query { ... }` y `type Mutation { ... }`. Los `Type` deben corresponder a los objetos del Producto 2.
- `resolvers.js` exporta `resolvers`: un objeto `{ Query: {...}, Mutation: {...} }`. Los resolvers no hablan con Mongo directamente: llaman a `service.js`.
- `service.js` accede a la base de datos:

  ```js
  import { db } from "../db/connection.js"
  // db.collection("nombre").find(...), insertOne(...), etc.
  ```

### Conectar un dominio en `index.js`

1. Importa su `typeDefs` y `resolvers` (ruta completa **con `.js`**; en ES modules no se resuelven carpetas ni extensiones solas).
2. Añádelos a los arrays de `mergeTypeDefs` y `mergeResolvers`:

   ```js
   const typeDefs = mergeTypeDefs([baseTypeDefs, usuarioTypeDefs])
   const resolvers = mergeResolvers([baseResolvers, usuarioResolvers])
   ```

`@graphql-tools/merge` fusiona los `type Query` y `type Mutation` de todos los dominios en uno solo. No conectes un dominio hasta que tenga contenido.

## Dependencias

El proyecto usa módulos ES (`import`/`export`, `"type": "module"`). Para añadir un paquete sin instalar Node en local:

```bash
docker run --rm -v "$PWD/backend":/app -w /app node:22-slim npm install <paquete>
docker compose up -d --build
```

Se ejecuta desde la raíz. Sube siempre `backend/package.json` y `backend/package-lock.json`. No se sube `node_modules`.

## Normas del grupo

- Commits en formato **Conventional Commits**: `feat`, `fix`, `chore`, `docs`, `refactor`... Por ejemplo: `feat(usuario): añade consulta para listar usuarios`.
- `.env` nunca se sube a Git. Contraseñas y URIs, nunca en el código.
- Este producto tiene su propio repositorio (distinto del de los productos anteriores).
- Sin Mongoose: se usa el driver nativo de `mongodb`.

## Notas útiles

- MongoDB crea `_id` de tipo `ObjectId`. En GraphQL llega como texto (`ID`), así que para buscar o borrar por id hay que convertirlo: `new ObjectId(id)` (importado de `mongodb`).
- Las variables de usuario y contraseña de Mongo solo se aplican al crear el volumen por primera vez. Si las cambias, ejecuta `docker compose down -v` y vuelve a levantar.
