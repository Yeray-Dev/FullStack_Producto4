/*
 * Prompts (IA: Claude, Anthropic) Yeray
 * 1. "¿Cómo pruebo con node:test una caché de lecturas, su invalidación tras una mutation y la deduplicación de peticiones simultáneas?"
 */
/**
 * @file Prueba de la caché y la deduplicación del cliente (frontend/js/graphql.js).
 * Sustituye fetch por una función falsa que cuenta las llamadas.
 */
import { test, beforeEach } from "node:test"
import assert from "node:assert/strict"

globalThis.window = { location: { pathname: "/src/dashboard.html", href: "" } }
let llamadas = 0
let fallar = false
globalThis.fetch = async () => {
  llamadas++
  await new Promise(r => setTimeout(r, 20))
  if (fallar) throw new TypeError("sin red")
  return { ok: true, json: async () => ({ data: { n: llamadas } }) }
}
const { graphqlRequest, invalidarCache, ErrorApi } = await import("../../frontend/js/graphql.js")

beforeEach(() => { llamadas = 0; fallar = false; invalidarCache() })

test("dos lecturas idénticas simultáneas = 1 petición", async () => {
  const [a, b] = await Promise.all([graphqlRequest("query { x }"), graphqlRequest("query { x }")])
  assert.equal(llamadas, 1); assert.deepEqual(a, b)
})
test("una lectura repetida se sirve de caché", async () => {
  await graphqlRequest("query { x }"); await graphqlRequest("query { x }")
  assert.equal(llamadas, 1)
})
test("variables distintas = peticiones distintas", async () => {
  await graphqlRequest("query($i:ID){ x }", { i: 1 }); await graphqlRequest("query($i:ID){ x }", { i: 2 })
  assert.equal(llamadas, 2)
})
test("una mutation invalida la caché y no se cachea", async () => {
  await graphqlRequest("query { x }")
  await graphqlRequest("mutation { y }"); await graphqlRequest("mutation { y }")
  await graphqlRequest("query { x }")
  assert.equal(llamadas, 4)
})
test("los errores no se cachean", async () => {
  fallar = true
  await assert.rejects(graphqlRequest("query { x }"), (e) => e instanceof ErrorApi && e.code === "NETWORK_ERROR")
  fallar = false
  await graphqlRequest("query { x }")
  assert.equal(llamadas, 2)
})
test("el resultado devuelto es una copia (no contamina la caché)", async () => {
  const a = await graphqlRequest("query { x }"); a.n = 999
  assert.notEqual((await graphqlRequest("query { x }")).n, 999)
})
