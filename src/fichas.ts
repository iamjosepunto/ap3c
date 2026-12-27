// UBICACION: src/fichas.ts
// Titulo, descripcion y pareja en el otro idioma de cada pagina. Lo usan App.tsx (al moverse por la web) y
// vite.config.ts (al generar el HTML de cada pagina): asi los dos dicen siempre lo mismo
import type { Guia, Pagina, Ruta } from './guia/tipos.ts'

export type Textos = {
  meta: { title: string; description: string; pagina: string; video: string }
  hero: { title: string }
  guia: { gracias: string }
  // Por su nombre ingles las de los videos y las apps; por su numero, las de la guia cuyo texto va en imagenes
  descripciones: Record<string, string>
}

// Lo que tienen en comun las direcciones de una pagina en los dos idiomas: su numeracion (7-5-2) o, en las que no
// llevan numero, si es del indice, que razon es o la contraportada
const claveSlug = (s: string) =>
  /^\d+(-\d+)*/.exec(s)?.[0] ??
  (/^(indice|index)(-\d+)?$/.test(s) ? 'indice' : /^(contraportada|back-cover)$/.test(s) ? 'contraportada' : null) ??
  /^(?:razon|reason)(-\d+)/.exec(s)?.[1] ??
  null

// La misma pagina en el otro idioma: la misma clave y, si hay varias, la misma posicion
export function equivalente(slug: string, antes: { rutas: Ruta[] }, despues: { rutas: Ruta[] }) {
  const n = claveSlug(slug)
  if (n === null) return despues.rutas[0]
  const de = (g: { rutas: Ruta[] }) => g.rutas.filter((r) => claveSlug(r.s) === n)
  const k = de(antes).findIndex((r) => r.s === slug)
  const lista = de(despues)
  return lista[Math.max(0, Math.min(k, lista.length - 1))] ?? despues.rutas[0]
}

// Nombre de la pagina: la opcion marcada del menu, el titulo del nivel o el de la web
function nombrePagina(g: Guia, pg: Pagina, textos: Textos) {
  if (/^(contraportada|back-cover)$/.test(pg.slug)) return textos.guia.gracias
  if (pg.menu === null) return pg.cap >= 0 && pg.cap < g.corto.length ? (pg.nombre ?? g.corto[pg.cap]) : textos.hero.title
  const marcado = pg.menu.items.find((it) => it.yo)
  if (marcado) return marcado.t
  if (!pg.menu.sinTitulo && pg.menu.titulo) return pg.menu.titulo
  return pg.nombre ?? textos.hero.title
}

// Su nombre y, si el mismo apartado ocupa varias paginas, cual de ellas es: «8.2.3 EMPEZAR, página 2 de 16»
export function nombreGuia(g: Guia, pg: Pagina, textos: Textos) {
  const nombre = nombrePagina(g, pg, textos)
  const iguales = g.paginas.filter((x) => nombrePagina(g, x, textos) === nombre)
  if (iguales.length < 2) return nombre
  const deCuantas = textos.meta.pagina.replace('{k}', String(iguales.findIndex((x) => x.p === pg.p) + 1)).replace('{n}', String(iguales.length))
  return `${nombre}, ${deCuantas}`
}

export const nombreVideo = (nombre: string, textos: Textos) => `${textos.meta.video}: ${nombre}`

// La portada no tiene nombre propio: lleva el titulo de la web
export const tituloDe = (nombre: string, textos: Textos) =>
  nombre === textos.hero.title ? textos.meta.title : `${nombre} | ${textos.hero.title}`

// Texto de la pagina en orden de lectura: lineas de la misma letra y color seguidas = un parrafo
export function parrafosGuia(pg: Pagina) {
  const lineas = pg.el
    .flatMap((e) => ((e.k === 't' || e.k === 'b') && e.s && e.s.trim().length > 1 ? [e] : []))
    .map((e) => ({ y: e.y, x: e.x, e: e.e, c: e.c.join(','), s: e.s.replace(/\s+/g, ' ').trim() }))
    .sort((a, b) => a.y - b.y || a.x - b.x)
  const parrafos: string[] = []
  let ant: (typeof lineas)[number] | null = null
  for (const l of lineas) {
    const sigue = ant !== null && ant.e === l.e && ant.c === l.c && l.y - ant.y <= 20 * l.e
    if (sigue) parrafos[parrafos.length - 1] += ' ' + l.s
    else parrafos.push(l.s)
    ant = l
  }
  return parrafos
}

// Las paginas con el texto dentro de imagenes tienen su descripcion escrita en los diccionarios
export const descripcionEscrita = (pg: Pagina, textos: Textos): string | undefined =>
  textos.descripciones[/^\d+(-\d+)*/.exec(pg.slug)?.[0] ?? '']

export function descripcionGuia(pg: Pagina, textos: Textos) {
  const escrita = descripcionEscrita(pg, textos)
  if (escrita) return escrita
  const resumen = parrafosGuia(pg).join(' ').replace(/\s+/g, ' ').trim()
  return resumen.length > 160 ? resumen.slice(0, 157).replace(/\s+\S*$/, '') + '...' : resumen || textos.meta.description
}
