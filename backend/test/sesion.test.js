/*
 * Prompts (IA: Claude, Anthropic) Shiny
 * 1. "¿Cómo pruebo login, roles y rechazo de acceso con node:test sin base de datos real?"
 */
/**
 * @file Prueba de login, roles y Socket.io sin MongoDB (con la sesión en memoria) (los services se sustituyen).
 * Ejecutar: npm test   (necesita Node 22.3+, usa mock.module)
 */
import { test, mock, before, after } from "node:test"
import assert from "node:assert/strict"
import https from "node:https"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { io as clienteSocket } from "socket.io-client"
import bcrypt from "bcryptjs"

// Certificado autofirmado temporal: la cookie es "secure", así que la prueba va por HTTPS real.
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tandem-"))
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", `${dir}/k.pem`, "-out", `${dir}/c.pem`, "-days", "1", "-subj", "/CN=localhost"], { stdio: "ignore" })

const hash = await bcrypt.hash("1234", 4)
const USUARIOS = [
  { id: "a1", email: "diego@uni.es", role: "ADMIN", name: "Diego", faculty: "x", nativeLanguage: "es", createdAt: "2026-01-01", password: hash },
  { id: "b2", email: "aina@uni.es", role: "STUDENT", name: "Aina", faculty: "x", nativeLanguage: "ca", createdAt: "2026-01-01", password: hash }
]
let intercambios = [{ id: "i1", email: "aina@uni.es" }]

mock.module("../src/usuario/service.js", { namedExports: {
  buscarPorEmail: async (email) => USUARIOS.find(u => u.email === email) ?? null,
  buscar: async (id) => USUARIOS.find(u => u.id === id) ?? null,
  listar: async () => USUARIOS, crear: async () => ({}), actualizar: async () => ({}),
  borrar: async (id) => USUARIOS.find(u => u.id === id) ?? null
} })
mock.module("../src/intercambio/service.js", { namedExports: {
  listar: async () => intercambios, buscar: async (id) => intercambios.find(i => i.id === id) ?? null,
  borrar: async (id) => intercambios.find(i => i.id === id) ?? null,
  listarPorEmail: async (e) => intercambios.filter(i => i.email === e),
  listarSeleccionados: async () => [], totalesPorIdioma: async () => [],
  marcarSeleccion: async () => null, crear: async (d) => ({ id: "n1", ...d })
} })

const express = (await import("express")).default
const { ApolloServer } = await import("@apollo/server")
const { expressMiddleware } = await import("@as-integrations/express5")
const { mergeTypeDefs, mergeResolvers } = await import("@graphql-tools/merge")
const { default: session } = await import("express-session")
const login = await import("../src/login/typeDefs.js")
const loginR = await import("../src/login/resolvers.js")
const usu = await import("../src/usuario/typeDefs.js")
const usuR = await import("../src/usuario/resolvers.js")
const int = await import("../src/intercambio/typeDefs.js")
const { montarSocket } = await import("../src/socket.js")
const intR = await import("../src/intercambio/resolvers.js")

let servidor, url, base
before(async () => {
  const app = express()
  app.set("trust proxy", 1)
  const apollo = new ApolloServer({
    typeDefs: mergeTypeDefs([login.typeDefs, usu.typeDefs, int.typeDefs]),
    resolvers: mergeResolvers([loginR.resolvers, usuR.resolvers, intR.resolvers])
  })
  await apollo.start()
  // Sesión en memoria: la de B (login/sesion.js) usa connect-mongo y necesita MongoDB.
  const sesion = session({ name: "tandem.sid", secret: "prueba", resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: "lax" } })
  const contexto = async ({ req }) => ({ usuario: req.session.usuario ?? null, req })
  app.use(sesion)
  app.use("/graphql", express.json(), expressMiddleware(apollo, { context: contexto }))
  servidor = https.createServer({ key: fs.readFileSync(`${dir}/k.pem`), cert: fs.readFileSync(`${dir}/c.pem`) }, app)
  montarSocket(servidor, sesion)
  await new Promise(r => servidor.listen(0, r))
  base = `https://localhost:${servidor.address().port}`
  url = `${base}/graphql`
})
after(() => { servidor.closeAllConnections?.(); servidor.close() })

/** Cliente mínimo con jar de cookies. Con .cookie() se reutiliza en Socket.io. */
function cliente() {
  let cookie = ""
  const f = async (query, variables) => {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }) },
      body: JSON.stringify({ query, variables })
    })
    const set = r.headers.get("set-cookie")
    if (set) cookie = set.split(";")[0].endsWith("=") ? "" : set.split(";")[0]
    const cuerpo = await r.json()
    return { codigo: cuerpo.errors?.[0]?.extensions?.code, data: cuerpo.data, set }
  }
  f.cookie = () => cookie
  return f
}
const LOGIN = `mutation($i: LoginInput!){ login(input:$i){ usuario{ email role } } }`

test("sin sesión: yo da UNAUTHENTICATED", async () => {
  assert.equal((await cliente()(`{ yo { email } }`)).codigo, "UNAUTHENTICATED")
})
test("credenciales malas: UNAUTHENTICATED y sin cookie", async () => {
  const r = await cliente()(LOGIN, { i: { email: "diego@uni.es", password: "mal" } })
  assert.equal(r.codigo, "UNAUTHENTICATED"); assert.equal(r.set, null)
})
test("login envía cookie httpOnly y yo la usa", async () => {
  const c = cliente()
  const r = await c(LOGIN, { i: { email: "aina@uni.es", password: "1234" } })
  assert.match(r.set, /tandem\.sid=/); assert.match(r.set, /HttpOnly/)
  assert.equal((await c(`{ yo { email } }`)).data.yo.email, "aina@uni.es")
})
test("roles: STUDENT no crea usuarios (FORBIDDEN), ADMIN sí pasa el control", async () => {
  const est = cliente(); await est(LOGIN, { i: { email: "aina@uni.es", password: "1234" } })
  const m = `mutation{ crearUsuario(usuario:{name:"x",email:"x@x.es",password:"1",faculty:"f",nativeLanguage:"es",role:STUDENT}){ id } }`
  assert.equal((await est(m)).codigo, "FORBIDDEN")
  assert.equal((await est(`{ intercambiosPorIdioma { total } }`)).codigo, "FORBIDDEN")
  const adm = cliente(); await adm(LOGIN, { i: { email: "diego@uni.es", password: "1234" } })
  assert.equal((await adm(`{ intercambiosPorIdioma { total } }`)).codigo, undefined)
})
test("borrar intercambio ajeno: FORBIDDEN para STUDENT", async () => {
  const otro = cliente(); await otro(LOGIN, { i: { email: "diego@uni.es", password: "1234" } })
  // diego es ADMIN: puede. Probamos con un estudiante que no es autor creando otro intercambio ajeno
  intercambios = [{ id: "i2", email: "diego@uni.es" }]
  const est = cliente(); await est(LOGIN, { i: { email: "aina@uni.es", password: "1234" } })
  assert.equal((await est(`mutation{ borrarIntercambio(id:"i2"){ id } }`)).codigo, "FORBIDDEN")
})
test("logout destruye la sesión", async () => {
  const c = cliente(); await c(LOGIN, { i: { email: "aina@uni.es", password: "1234" } })
  assert.equal((await c(`mutation{ logout }`)).data.logout, true)
  assert.equal((await c(`{ yo { email } }`)).codigo, "UNAUTHENTICATED")
})

test("Socket.io: sin sesión se rechaza; con sesión recibe intercambio:nuevo al publicar", async () => {
  const anonimo = clienteSocket(base, { rejectUnauthorized: false })
  const error = await new Promise(r => anonimo.on("connect_error", r))
  assert.equal(error.message, "UNAUTHENTICATED"); anonimo.close()

  const c = cliente(); await c(LOGIN, { i: { email: "aina@uni.es", password: "1234" } })
  const socket = clienteSocket(base, { rejectUnauthorized: false, extraHeaders: { Cookie: c.cookie() } })
  await new Promise((ok, ko) => { socket.on("connect", ok); socket.on("connect_error", ko) })
  const recibido = new Promise(r => socket.on("intercambio:nuevo", r))
  const nuevo = `mutation{ publicarIntercambio(intercambio:{titulo:"Hola",fecha:"2026-12-17",descripcion:"d",tipo:OFFER,idioma:ES,nivel:B1,aCambioDe:EN,modalidad:ONLINE,disponibilidad:"tardes"}){ id } }`
  assert.equal((await c(nuevo)).codigo, undefined)
  assert.equal((await recibido).titulo, "Hola"); socket.close()
})
