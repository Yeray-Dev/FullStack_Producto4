/**
 * @file Datos iniciales de intercambios, portados del Producto 2.
 * Solo se insertan si la colección está vacía, para que el consultor
 * encuentre datos al abrir el proyecto por primera vez.
 */
import { Intercambio } from "./modelo.js"

const INTERCAMBIOS = [
  {
    titulo: "Alemán nativo por español, quedamos a charlar",
    email: "j@uni.es",
    fecha: "2026-11-06",
    descripcion: "Soy de Múnich, de Erasmus este curso. Me encantaría quedar para tomar algo y charlar en alemán y español.",
    tipo: "OFFER", idioma: "DE", nivel: "NT", aCambioDe: "ES",
    modalidad: "IN_PERSON", disponibilidad: "Tardes",
  },
  {
    titulo: "Practicar inglés a cambio de catalán",
    email: "aina@uni.es",
    fecha: "2026-11-06",
    descripcion: "Preparo el C1 y necesito soltura hablando. Ofrezco catalán nativo y paciencia infinita.",
    tipo: "REQUEST", idioma: "EN", nivel: "B2", aCambioDe: "CA",
    modalidad: "ONLINE", disponibilidad: "Fines de semana",
  },
  {
    titulo: "Francés viendo series o paseando por el Retiro",
    email: "camille@uni.es",
    fecha: "2026-11-06",
    descripcion: "Lyonnaise en Madrid. Podemos ver series en francés y comentarlas, o pasear por el Retiro.",
    tipo: "OFFER", idioma: "FR", nivel: "NT", aCambioDe: "ES",
    modalidad: "BOTH", disponibilidad: "Mañanas",
  },
  {
    titulo: "Japonés básico: busco conversación con nativos",
    email: "diego@uni.es",
    fecha: "2026-11-05",
    descripcion: "Estudio japonés por mi cuenta y quiero practicar conversación básica con alguien nativo.",
    tipo: "REQUEST", idioma: "JA", nivel: "A2", aCambioDe: "ES",
    modalidad: "ONLINE", disponibilidad: "Noches",
  },
  {
    titulo: "Italiano en un café semanal",
    email: "marco@uni.es",
    fecha: "2026-11-05",
    descripcion: "Romano, doctorado en Historia. Un café a la semana en la cafetería de la facultad.",
    tipo: "OFFER", idioma: "IT", nivel: "NT", aCambioDe: "EN",
    modalidad: "IN_PERSON", disponibilidad: "Mediodía",
  },
  {
    titulo: "Portugués antes de mi viaje a Lisboa",
    email: "sofia@uni.es",
    fecha: "2026-11-04",
    descripcion: "Me voy de intercambio a Lisboa en febrero. Busco a alguien para practicar antes del viaje.",
    tipo: "REQUEST", idioma: "PT", nivel: "B1", aCambioDe: "FR",
    modalidad: "BOTH", disponibilidad: "Flexible",
  },
]

/**
 * Inserta los intercambios de ejemplo si la colección está vacía.
 * No hace nada si ya hay datos, para no duplicar en cada arranque.
 * @returns {Promise<void>}
 */
export async function sembrarIntercambios() {
  if (await Intercambio.exists({})) return
  await Intercambio.insertMany(INTERCAMBIOS)
}