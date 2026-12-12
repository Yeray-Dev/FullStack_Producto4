import express from "express"
import { ApolloServer } from "@apollo/server"
import { expressMiddleware } from "@as-integrations/express5"
import { mergeTypeDefs, mergeResolvers } from "@graphql-tools/merge"
import path from 'node:path';

import "./db/connection.js"
import { typeDefs as intercambioTypeDefs } from "./intercambio/typeDefs.js"
import { resolvers as intercambioResolvers } from "./intercambio/resolvers.js"
import { inicializarIntercambios } from "./intercambio/inicializar.js"
import { typeDefs as usuarioTypeDefs } from "./usuario/typeDefs.js"
import { resolvers as usuarioResolvers } from "./usuario/resolvers.js"
import { inicializarUsuarios } from "./usuario/inicializar.js"
import { typeDefs as loginTypeDefs } from "./login/typeDefs.js"
import { resolvers as loginResolvers } from "./login/resolvers.js"
import { verificarToken } from "./login/service.js"

await inicializarIntercambios()
await inicializarUsuarios()

const PORT = process.env.PORT || 4000
const FRONTENDPATH = path.join(process.cwd(), "/frontend")



const baseTypeDefs = `
	type Query {
		health: String!
	}
`

const baseResolvers = {
	Query: {
		health: () => "ok"
	}
}
const contexto = async ({ req }) => {
  const cabecera = req.headers.authorization || ""
  const token = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : null
  const usuario = token ? verificarToken(token) : null
  return { usuario }
}

const typeDefs = mergeTypeDefs([baseTypeDefs, intercambioTypeDefs, usuarioTypeDefs, loginTypeDefs])
const resolvers = mergeResolvers([baseResolvers, intercambioResolvers, usuarioResolvers, loginResolvers])
const server = new ApolloServer({ typeDefs, resolvers, includeStacktraceInErrorResponses: false })
await server.start()

const app = express()

app.use("/graphql", express.json(), expressMiddleware(server, {context: contexto}))
app.use(express.static(FRONTENDPATH))
app.get('/', (req, res) => {
	res.redirect("/src/login.html")
})
app.listen(PORT, () => console.log(`API en http://localhost:${PORT}/graphql`))
