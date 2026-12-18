# Contratos Producto 4

## A — Cliente fetch (Yeray)
- Firma: `graphqlRequest(query, variables)` → devuelve `data` (Promise)
- Errores que lanza:
  - HTTP (500, 404…) o sin conexión → error de red
  - `errors` de GraphQL → error con el `extensions.code` del servidor
  - Más de 10 s sin respuesta → error de timeout
- Si el código es `UNAUTHENTICATED` → redirige a login
- Va con la cookie de sesión. Sin tokens ni `Authorization`
- Nadie llama a fetch directamente: las páginas usan almacenaje.js y almacenaje.js usa graphqlRequest
- almacenaje.js mantiene los mismos nombres de funciones que en el P2; las páginas no cambian

| Función de almacenaje.js | Qué hace | Query/mutation (B/C) | Rol necesario (B) |
|---|---|---|---|
| obtenerUsuarioActivo() | Devuelve el usuario de la sesión actual | | |
| obtenerUsuarios() | Lista todos los usuarios | query `usuarios` | |
| crearUsuario(datos) | Da de alta un usuario | mutation `crearUsuario(usuario)` | |
| borrarUsuario(id) | Borra un usuario | mutation `borrarUsuario(id)` | |
| loguearUsuario(email, password) | Inicia sesión | | |
| cerrarSesion() | Cierra la sesión | | |
| publicarIntercambio(intercambio) | Crea un intercambio | mutation `publicarIntercambio(intercambio)` | |
| obtenerIntercambios() | Lista los intercambios | query `intercambios` | |
| obtenerMisIntercambios() | Lista los intercambios del usuario (todos si es admin) | query `misIntercambios` | |
| borrarIntercambio(id) | Borra un intercambio | mutation `borrarIntercambio(id)` | |
| obtenerSeleccion() | Devuelve los intercambios seleccionados por el usuario | query `intercambiosSeleccionados` (el front usa solo el `id`) | |
| seleccionarIntercambio(id) | Añade un intercambio a la selección | mutation `seleccionarIntercambio(id)` | |
| deseleccionarIntercambio(id) | Quita un intercambio de la selección | mutation `deseleccionarIntercambio(id)` | |

### Dudas para el grupo
- **cerrarSesion()** ahora no es async y pasará a serlo, porque tiene que avisar al servidor. Las páginas que la llamen tendrán que hacer el await o redirigir después.
- **Selección** (las 3 últimas funciones): en el P2 se guardaba en el navegador y ahora tiene que guardarse en el servidor. ¿Existe en el P3? Si no, C tiene que añadirla (por ejemplo, un campo en el usuario) y crear sus operaciones.
- **obtenerUsuarioActivo()** saldrá de la sesión (por ejemplo, una query `me`), no del almacenamiento local.

## B — Sesión y roles (Uri)
- Login: `login(input: { email, password })` → devuelve `AuthPayload` con el usuario dentro. Credenciales malas → `UNAUTHENTICATED` (401)
- Logout: `logout` → `Boolean`. Siempre `true`, aunque no hubiera sesión
- Usuario activo: `yo` → `Usuario`. Lanza `UNAUTHENTICATED` si no hay sesión, y el cliente de A lo aprovecha para redirigir al login. De aquí sale `obtenerUsuarioActivo()`
- Todo por GraphQL, no hay rutas REST
- Sesión en el servidor con `express-session` y store en Mongo (`connect-mongo`), colección `sesiones`
- Sin tokens ni `Authorization`: el JWT se ha quitado del proyecto
- Cookie `tandem.sid` → `httpOnly`, `sameSite=lax`, `secure` solo en producción, caduca a las 2 h
- El id de sesión se regenera al entrar, contra session fixation
- En la sesión se guarda: `{ id, role, email }`. El email hace falta porque el dueño de un intercambio se identifica por email, no por id
- En el contexto: `contexto.usuario = { id, role, email }`, o `null` sin sesión. En castellano como el resto del código, no `context.user`
- Para D: la sesión está exportada en `backend/src/login/sesion.js` como `sesion`, lista para el socket
- Roles: `STUDENT` y `ADMIN`
- Helpers en `login/autorizacion.js`:
  - `exigirUsuario(contexto)` → `UNAUTHENTICATED` (401)
  - `exigirPermiso(contexto, accion, recurso)` → `FORBIDDEN` (403)
  - `exigirAdmin(contexto)` → se mantiene por compatibilidad, pero mejor el anterior
- La política está en `login/permisos.js`. Los resolvers no miran el rol, preguntan
- Para las acciones de alcance "el suyo": buscar el recurso primero y pasárselo al helper

| Acción | STUDENT | ADMIN |
|---|---|---|
| `intercambio:listar` | sí | sí |
| `intercambio:crear` | sí | sí |
| `intercambio:seleccionar` | sí | sí |
| `intercambio:editar` | el suyo | todos |
| `intercambio:borrar` | el suyo | todos |
| `usuario:listar` | — | sí |
| `usuario:crear` | — | sí |
| `usuario:ver` | el suyo | todos |
| `usuario:editar` | el suyo | todos |
| `usuario:borrar` | — | sí |
| `estadisticas:ver` | — | sí |


## C — Mongoose (Marc)
- IDs al front: `id` en texto (ObjectId de Mongo), nunca `_id`. El front no puede usar `Number(id)`: daría `NaN`
- Fechas: texto `AAAA-MM-DD` (`fecha` y `createdAt`), igual que en el P2
- Enums en mayúsculas como en el P3 (`DE`, `IN_PERSON`, `OFFER`, `STUDENT`). `almacenaje.js` convierte desde y hacia los valores del front
- Las operaciones del P3 mantienen su nombre. Cambios en el esquema GraphQL:
  - `seleccionado` pasa a ser por usuario: indica si lo ha seleccionado el usuario de la sesión
  - `NuevoIntercambio.email` pasa a opcional: por defecto, el de la sesión. Solo un admin puede indicar otro
  - Nueva query `intercambiosPorIdioma`, solo admin: lista de `{ idioma, total }`
- Errores: `DATOS_INVALIDOS` (400, con la lista en `extensions.errores`), `NO_ENCONTRADO` (404), `EMAIL_REPETIDO` (409)
- Necesito de B: `context.user = { id, rol }`, `requireAuth` y `requireRole`
- Decidido: el dashboard muestra todos los intercambios; en la página Intercambios cada uno ve y borra solo los suyos, y el admin todos; Usuarios es solo para el admin
  - Nueva query `misIntercambios`: los del usuario de la sesión, o todos si es admin

## D — Socket.io (Laura)
- Recibe el servidor así: `backend/src/socket.js` exporta `montarSocket(httpsServer, sesion, opciones?)` (lo llama `index.js` antes de `listen`, con la `sesion` de `login/sesion.js`) y `emitir(evento, datos, sala?)`. También `salaUsuario(id)`. `index.js` exporta `app` y `httpsServer`
- Solo conectan usuarios con sesión (se reutiliza la cookie); si no, `connect_error` con `UNAUTHENTICATED`
- Al conectar, el socket entra en la sala `user:<id>` y, si es ADMIN, en `admin`, y recibe `conectado { id, role }`
- El servidor revisa la sesión de cada socket cada 30 s: si se cerró (logout) o caducó, lo corta (`disconnect`, motivo `io server disconnect`). No hace falta tocar `login/`
- `emitir(evento, datos)` va a todos; `emitir(evento, datos, sala)` solo a esa sala. Sin Socket.io montado (pruebas) no hace nada
- `por` es el id del usuario que hizo el cambio; el cliente lo usa para no avisarle de lo suyo
- Eventos (los datos son mínimos: el cliente vuelve a pedir lo que necesite):

| Evento | Quién emite | A quién | Datos |
|---|---|---|---|
| `conectado` | servidor, al conectar | ese socket | `{ id, role }` |
| `intercambio:nuevo` | `publicarIntercambio` | todos | `{ id, titulo, idioma, tipo, por }` |
| `intercambio:borrado` | `borrarIntercambio` | todos | `{ id, por }` |
| `intercambio:seleccionado` | `seleccionarIntercambio` y `deseleccionarIntercambio` | `user:<id>` (pestañas del mismo usuario) | `{ id, seleccionado, por }` |

- Cliente: `frontend/js/tiempo-real.js` exporta `iniciarTiempoReal({ alCambio })`. Cada evento vacía la caché (`invalidarCache`) y llama a `alCambio(evento, datos, yo)`. Se llama también con `"reconectado"` al volver la conexión

## Común
- Variables de entorno: PORT, MONGO_URI, SESSION_SECRET, SSL_KEY_PATH, SSL_CERT_PATH
- Ramas `feat/...` → PR a develop
- Límite para rellenar esto: sáb 12, 12:00
