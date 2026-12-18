/*
 * Prompts (IA: Claude, Anthropic) Laura 
 * 1. "¿Cómo pruebo eventos de Socket.io por sala y el rechazo sin sesión con node:test y sin base de datos real?"
 */
/**
 * @file Pruebas de Socket.io (parte D): salas, eventos tras mutations y corte de sesión.
 * No necesita MongoDB: sesión en memoria y services sustituidos.
 * Ejecutar: npm test   (Node 22.3+, usa mock.module)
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

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tandem-socket-"))
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", `${dir}/k.pem`, "-out", `${dir}/c.pem`, "-days", "1", "-subj", "/CN=localhost"], { stdio: "ignore" })

const hash = await bcrypt.hash("1234", 4)
const USUARIOS = [
  { id: "a1", email: "diego@uni.es", role: "ADMIN", name: "Diego", faculty: "x", nativeLanguage: "es", createdAt: "2026-01-01", password: hash },
  { id: "b2", email: "aina@uni.es", role: "STUDENT", name: "Aina", faculty: "x", nativeLanguage: "ca", createdAt: "2026-01-01", password: hash }
]
const intercambios = [{ id: "i1", email: "aina@uni.es" }]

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
  marcarSeleccion: async (id) => ({ id }), crear: async (d) => ({ id: "n1", ...d })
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
const intR = await import("../src/intercambio/resolvers.js")
const { montarSocket, emitir } = await import("../src/socket.js")

let servidor, url, base
const abiertos = []

before(async () => {
  const app = express()
  const apollo = new ApolloServer({
    typeDefs: mergeTypeDefs([login.typeDefs, usu.typeDefs, int.typeDefs]),
    resolvers: mergeResolvers([loginR.resolvers, usuR.resolvers, intR.resolvers])
  })
  await apollo.start()
  const sesion = session({ name: "tandem.sid", secret: "prueba", resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: "lax" } })
  const contexto = async ({ req }) => ({ usuario: req.session.usuario ?? null, req })
  app.use(sesion)
  app.use("/graphql", express.json(), expressMiddleware(apollo, { context: contexto }))
  servidor = https.createServer({ key: fs.readFileSync(`${dir}/k.pem`), cert: fs.readFileSync(`${dir}/c.pem`) }, app)
  montarSocket(servidor, sesion, { comprobarCadaMs: 100 })
  await new Promise(r => servidor.listen(0, r))
  base = `https://localhost:${servidor.address().port}`
  url = `${base}/graphql`
})
after(() => { abiertos.forEach(s => s.close()); servidor.closeAllConnections?.(); servidor.close() })

/** Cliente GraphQL mínimo con jar de cookies (igual que en sesion.test.js). */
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
    return { codigo: cuerpo.errors?.[0]?.extensions?.code, data: cuerpo.data }
  }
  f.cookie = () => cookie
  return f
}
const LOGIN = `mutation($i: LoginInput!){ login(input:$i){ usuario{ email role } } }`
const AINA = { i: { email: "aina@uni.es", password: "1234" } }
const DIEGO = { i: { email: "diego@uni.es", password: "1234" } }

/** Espera un evento (con tiempo máximo). Hay que llamarla ANTES de lanzar la mutation. */
const esperar = (socket, evento, ms = 2000) => new Promise((ok, ko) => {
  const t = setTimeout(() => ko(new Error(`No llegó ${evento} en ${ms} ms`)), ms)
  socket.once(evento, (datos) => { clearTimeout(t); ok(datos) })
})
/** Comprueba que un evento NO llega durante un rato. */
const noLlega = (socket, evento, ms = 300) => new Promise((ok, ko) => {
  const f = () => ko(new Error(`${evento} no debía llegar`))
  socket.once(evento, f)
  setTimeout(() => { socket.off(evento, f); ok() }, ms)
})
/** Conecta un socket con la cookie del cliente y espera el evento "conectado". */
async function conectar(c) {
  const socket = clienteSocket(base, { rejectUnauthorized: false, extraHeaders: { Cookie: c.cookie() } })
  abiertos.push(socket)
  const conectado = esperar(socket, "conectado")
  await new Promise((ok, ko) => { socket.on("connect", ok); socket.on("connect_error", ko) })
  return { socket, yo: await conectado }
}

test("al conectar el servidor dice quién eres (conectado)", async () => {
  const c = cliente(); await c(LOGIN, AINA)
  const { yo } = await conectar(c)
  assert.deepEqual(yo, { id: "b2", role: "STUDENT" })
})

test("publicar avisa a los demás e incluye quién publica (por)", async () => {
  const diego = cliente(); await diego(LOGIN, DIEGO)
  const { socket } = await conectar(diego)
  const aina = cliente(); await aina(LOGIN, AINA)
  const recibido = esperar(socket, "intercambio:nuevo")
  const nuevo = `mutation{ publicarIntercambio(intercambio:{titulo:"Hola",fecha:"2026-12-17",descripcion:"d",tipo:OFFER,idioma:ES,nivel:B1,aCambioDe:EN,modalidad:ONLINE,disponibilidad:"tardes"}){ id } }`
  assert.equal((await aina(nuevo)).codigo, undefined)
  assert.deepEqual(await recibido, { id: "n1", titulo: "Hola", idioma: "ES", tipo: "OFFER", por: "b2" })
})

test("borrar un intercambio emite intercambio:borrado a los demás", async () => {
  const aina = cliente(); await aina(LOGIN, AINA)
  const { socket } = await conectar(aina)
  const diego = cliente(); await diego(LOGIN, DIEGO)
  const recibido = esperar(socket, "intercambio:borrado")
  assert.equal((await diego(`mutation{ borrarIntercambio(id:"i1"){ id } }`)).codigo, undefined)
  assert.deepEqual(await recibido, { id: "i1", por: "a1" })
})

test("seleccionar solo avisa a las pestañas del propio usuario", async () => {
  const aina = cliente(); await aina(LOGIN, AINA)
  const otraPestana = (await conectar(aina)).socket
  const propia = (await conectar(aina)).socket
  const diego = cliente(); await diego(LOGIN, DIEGO)
  const ajeno = (await conectar(diego)).socket

  const recibido = esperar(otraPestana, "intercambio:seleccionado")
  const nada = noLlega(ajeno, "intercambio:seleccionado")
  assert.equal((await aina(`mutation{ seleccionarIntercambio(id:"i1"){ id } }`)).codigo, undefined)
  assert.deepEqual(await recibido, { id: "i1", seleccionado: true, por: "b2" })
  await nada
  propia.close()
})

test("emitir a la sala admin no llega a un estudiante", async () => {
  const diego = cliente(); await diego(LOGIN, DIEGO)
  const admin = (await conectar(diego)).socket
  const aina = cliente(); await aina(LOGIN, AINA)
  const estudiante = (await conectar(aina)).socket

  const recibido = esperar(admin, "prueba:admin")
  const nada = noLlega(estudiante, "prueba:admin")
  emitir("prueba:admin", { ok: true }, "admin")
  assert.deepEqual(await recibido, { ok: true })
  await nada
})

test("al cerrar sesión el servidor corta el socket", { timeout: 5000 }, async () => {
  const c = cliente(); await c(LOGIN, AINA)
  const { socket } = await conectar(c)
  const motivo = new Promise(r => socket.on("disconnect", r))
  assert.equal((await c(`mutation{ logout }`)).data.logout, true)
  assert.equal(await motivo, "io server disconnect")
})
