/**
 * @file Lógica del login: comprobar credenciales y firmar/verificar tokens.
 */
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { buscarPorEmail } from "../usuario/service.js"

export async function autenticar(email, password) {
    const usuario = await buscarPorEmail(email);
    if(!usuario) return null;
    const coincide = await bcrypt.compare(password, usuario.password);
    return coincide ? usuario : null;
}


export function firmarToken(usuario) {
  return jwt.sign({ id: usuario.id, email: usuario.email, role: usuario.role }, process.env.JWT_SECRET, { expiresIn: "2h" })
}

export function verificarToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return null;
  }
}