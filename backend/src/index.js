/*
 * Prompts (IA: Claude, Anthropic) Yeray
 * 1. "¿Cómo monto Express y Apollo Server sobre https.createServer con un certificado autofirmado?"
 * 2. "¿Cómo sirvo el frontend estático desde Express y exporto app y httpsServer para que otros módulos monten Socket.io?"
 */
import { CERTIFICADOS } from "./certificados.js"   
import express from "express"
import { ApolloServer } from "@apollo/server"
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer"
import { expressMiddleware } from "@as-integrations/express5"
import { mergeTypeDefs, mergeResolvers } from "@graphql-tools/merge"
import path from 'node:path';
import https from 'node:https'

import "./db/connection.js"
import { typeDefs as intercambioTypeDefs } from "./intercambio/typeDefs.js"
import { resolvers as intercambioResolvers } from "./intercambio/resolvers.js"
import { inicializarIntercambios } from "./intercambio/inicializar.js"
import { typeDefs as usuarioTypeDefs } from "./usuario/typeDefs.js"
import { resolvers as usuarioResolvers } from "./usuario/resolvers.js"
import { inicializarUsuarios } from "./usuario/inicializar.js"
import { typeDefs as loginTypeDefs } from "./login/typeDefs.js"
import { resolvers as loginResolvers } from "./login/resolvers.js"
import { sesion } from "./login/sesion.js"
import { montarSocket } from "./socket.js"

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
const contexto = async ({ req }) => ({ usuario: req.session.usuario ?? null, req })

const app = express()
const typeDefs = mergeTypeDefs([baseTypeDefs, intercambioTypeDefs, usuarioTypeDefs, loginTypeDefs])
const resolvers = mergeResolvers([baseResolvers, intercambioResolvers, usuarioResolvers, loginResolvers])
const httpsServer = https.createServer(CERTIFICADOS, app)
const server = new ApolloServer({ 
	typeDefs, 
	resolvers, 
	includeStacktraceInErrorResponses: false,
	plugins: [ApolloServerPluginDrainHttpServer({
		httpServer : httpsServer
	})],
})
await server.start()

app.use(sesion)
app.use("/graphql", express.json(), expressMiddleware(server, {context: contexto}))
app.use(express.static(FRONTENDPATH))
app.get('/', (req, res) => {
	res.redirect("/src/login.html")
})
montarSocket(httpsServer, sesion)
httpsServer.listen(PORT, () => console.log(`Tándem en https://localhost (puerto interno ${PORT}): web, /graphql y Socket.io`))

// Para quien necesite el servidor. Socket.io ya está montado arriba.
export { app, httpsServer }
