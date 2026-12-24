// UBICACION: vite.config.ts
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const DOMINIO = 'https://ap3c.app'
const IDIOMAS = ['en', 'es'] as const
const OG_LOCALES = { en: 'en_US', es: 'es_ES' } as const

type Idioma = (typeof IDIOMAS)[number]

// Se lee el JSON en vez de importar src/rutas.ts: un import relativo sin
// extension rompe tsc cuando moduleResolution es node16 o nodenext
const RAIZ = process.cwd()
const TABLA = JSON.parse(
  readFileSync(join(RAIZ, 'src', 'slugs.json'), 'utf8')
) as { principal: Record<Idioma, string[]>; apps: Record<Idioma, string[]>; alias: Record<Idioma, Record<string, string>> }
const SLUGS = TABLA.principal
const SLUGS_APPS = TABLA.apps
const APPS = SLUGS.en.indexOf('apps')

function leerDiccionario(idioma: Idioma) {
  const crudo = readFileSync(join(RAIZ, 'src', 'locales', `${idioma}.json`), 'utf8')
  return JSON.parse(crudo) as {
    meta: { title: string; description: string }
    hero: { title: string }
    videos: Record<string, string>
    apps: Record<string, string>
    eliminar?: { aviso: string }
  }
}

function escapar(texto: string) {
  return texto.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

// Sustituye el contenido de una etiqueta meta sin depender del formato ni de
// los saltos de linea, que vite puede haber compactado al compilar
function ponerMeta(html: string, atributo: string, clave: string, valor: string) {
  const patron = new RegExp(`<meta\\s+${atributo}="${clave}"[\\s\\S]*?/?>`, 'i')
  return html.replace(patron, `<meta ${atributo}="${clave}" content="${escapar(valor)}" />`)
}

// Las direcciones acaban en «/», como en src/rutas.ts: cada pagina es una carpeta y sin ella GitHub Pages redirige
const caminoVideo = (idioma: Idioma, indice: number, sub: number | null = null) =>
  `/${idioma}/${SLUGS[idioma][indice]}/${sub === null ? '' : `${SLUGS_APPS[idioma][sub]}/`}`

function paginaDe(plantilla: string, idioma: Idioma, indice: number, sub: number | null = null) {
  const dic = leerDiccionario(idioma)
  const alterno: Idioma = idioma === 'es' ? 'en' : 'es'
  const url = `${DOMINIO}${caminoVideo(idioma, indice, sub)}`
  // La clave del diccionario es el propio slug, asi el orden lo manda slugs.json
  const nombre = sub === null ? dic.videos[`v${indice}`] : dic.apps[SLUGS_APPS[idioma][sub]]
  const titulo = `${nombre} | ${dic.hero.title}`
  const descripcion = dic.meta.description

  let html = plantilla
  html = html.replace(/<html lang="[^"]*"/i, `<html lang="${idioma}"`)
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapar(titulo)}</title>`)
  html = ponerMeta(html, 'name', 'description', descripcion)
  html = ponerMeta(html, 'property', 'og:title', titulo)
  html = ponerMeta(html, 'property', 'og:description', descripcion)
  html = ponerMeta(html, 'property', 'og:url', url)
  html = ponerMeta(html, 'property', 'og:locale', OG_LOCALES[idioma])
  html = ponerMeta(html, 'property', 'og:locale:alternate', OG_LOCALES[alterno])
  // Imagen social propia de cada idioma: el eslogan que lleva dentro cambia
  html = ponerMeta(html, 'property', 'og:image', `${DOMINIO}/og-${idioma}.png`)
  html = ponerMeta(html, 'property', 'og:image:alt', titulo)
  html = html.replace(/<link\s+rel="canonical"[\s\S]*?\/?>/i, `<link rel="canonical" href="${url}" />`)

  // hreflang: le dice al buscador que estas dos paginas son la misma en dos idiomas
  const alternas = [
    `<link rel="alternate" hreflang="${idioma}" href="${url}" />`,
    `<link rel="alternate" hreflang="${alterno}" href="${DOMINIO}${caminoVideo(alterno, indice, sub)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${DOMINIO}${caminoVideo('en', indice, sub)}" />`
  ].join('\n    ')

  html = html.replace(/<\/head>/i, `  ${alternas}\n  </head>`)

  // 09-12-2026 TAREA 0041: ELIMINAR CUENTA lleva su aviso (como pedir el borrado sin la app) dentro de la pagina,
  // para que lo lea quien entre sin ejecutar nada (Google Play)
  const aviso = sub === null && SLUGS.en[indice] === 'delete-account' ? dic.eliminar?.aviso : undefined
  if (!aviso) return html
  const cuerpo =
    `<main style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"><h1>${escapar(nombre)}</h1>` +
    `<p><a href="https://t.me/ap3cApp">${escapar(aviso)}</a></p></main>`
  return html.replace(/<div id="root"><\/div>/i, `<div id="root">${cuerpo}</div>`)
}

// ---- 19-11-2026 WEB = GUIA: cada pagina de la guia (public/guia-web/guia-<idioma>.json) tiene su propia
// carpeta dist/<idioma>/<slug>/index.html con su titulo, su descripcion, su canonical, su hreflang (la misma
// pagina en el otro idioma: misma numeracion) y el texto de la pagina dentro de #root, para que el buscador lo
// lea sin ejecutar nada (React lo sustituye al arrancar). /idioma sola es la portada
type RgbG = [number, number, number]
type ElG = { k: string; x?: number; y?: number; e?: number; c?: RgbG; s?: string }
type ItemG = { t: string; to: { p?: number; v?: number; url?: string }; yo: boolean }
type PaginaG = {
  n: string
  p: number
  cap: number
  slug: string
  nombre?: string
  menu: { titulo: string; sinTitulo: boolean; items: ItemG[] } | null
  el: ElG[]
}
type RutaG = { s: string; p: number; v: number }
type GuiaG = { paginas: PaginaG[]; rutas: RutaG[]; corto: string[] }

function leerGuia(idioma: Idioma) {
  return JSON.parse(readFileSync(join(RAIZ, 'public', 'guia-web', `guia-${idioma}.json`), 'utf8')) as GuiaG
}

const caminoGuia = (idioma: Idioma, slug: string) => (slug === '' ? `/${idioma}/` : `/${idioma}/${slug}/`)

// Lo que tienen en comun las direcciones de una pagina en los dos idiomas (igual que App.tsx): su numeracion (7-5-2) o, en las que no
// llevan numero, si es del indice, que razon es o la contraportada
const claveSlug = (s: string) =>
  /^\d+(-\d+)*/.exec(s)?.[0] ??
  (/^(indice|index)(-\d+)?$/.test(s) ? 'indice' : /^(contraportada|back-cover)$/.test(s) ? 'contraportada' : null) ??
  /^(?:razon|reason)(-\d+)/.exec(s)?.[1] ??
  null

// La misma pagina en el otro idioma (igual que App.tsx, equivalente): la misma clave y la misma posicion
function equivalenteGuia(slug: string, antes: GuiaG, despues: GuiaG) {
  const n = claveSlug(slug)
  if (n === null) return despues.rutas[0].s
  const de = (g: GuiaG) => g.rutas.filter((r) => claveSlug(r.s) === n)
  const k = de(antes).findIndex((r) => r.s === slug)
  const lista = de(despues)
  return (lista[Math.max(0, Math.min(k, lista.length - 1))] ?? despues.rutas[0]).s
}

// Nombre de la pagina: el mismo que pone App.tsx (la opcion marcada del menu, el titulo del nivel o el de la web)
function nombreGuia(g: GuiaG, pg: PaginaG, v: number, titulo: string) {
  if (pg.menu === null) return pg.cap >= 0 && pg.cap < g.corto.length ? (pg.nombre ?? g.corto[pg.cap]) : titulo
  const marcado = pg.menu.items.find((it) => (v > 0 ? it.to.p === pg.p && (it.to.v ?? 0) === v : it.yo))
  if (marcado) return marcado.t
  if (!pg.menu.sinTitulo && pg.menu.titulo) return pg.menu.titulo
  if (pg.nombre) return pg.nombre
  return titulo
}

const sinEtiquetas = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Texto de la pagina en orden de lectura: lineas de la misma letra y color seguidas = un parrafo
function parrafosGuia(pg: PaginaG) {
  const lineas = pg.el
    .filter((e) => (e.k === 't' || e.k === 'b') && e.s && e.s.trim().length > 1)
    .map((e) => ({ y: e.y ?? 0, x: e.x ?? 0, e: e.e ?? 3, c: (e.c ?? [0, 0, 0]).join(','), s: (e.s ?? '').replace(/\s+/g, ' ').trim() }))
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

function paginaGuia(
  plantilla: string,
  idioma: Idioma,
  g: GuiaG,
  otra: GuiaG,
  ruta: RutaG
) {
  const dic = leerDiccionario(idioma)
  const alterno: Idioma = idioma === 'es' ? 'en' : 'es'
  const pg = g.paginas.find((x) => x.p === ruta.p) as PaginaG
  // Las variantes (la misma pagina con otro boton del menu en amarillo) apuntan a su pagina principal
  const principal = g.rutas.find((r) => r.p === ruta.p && r.v === 0) ?? ruta
  const canonical = `${DOMINIO}${caminoGuia(idioma, principal.s)}`
  const nombre = nombreGuia(g, pg, ruta.v, dic.hero.title)
  // Portada y contraportada no tienen nombre propio: el titulo de la web (sin «App Place Catalog | App Place Catalog»)
  const titulo = ruta.s === '' || nombre === dic.hero.title ? dic.meta.title : `${nombre} | ${dic.hero.title}`
  const parrafos = parrafosGuia(pg)
  const resumen = parrafos.join(' ').replace(/\s+/g, ' ').trim()
  const descripcion = resumen.length > 160 ? resumen.slice(0, 157).replace(/\s+\S*$/, '') + '...' : resumen || dic.meta.description

  let html = plantilla
  html = html.replace(/<html lang="[^"]*"/i, `<html lang="${idioma}"`)
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapar(titulo)}</title>`)
  html = ponerMeta(html, 'name', 'description', descripcion)
  html = ponerMeta(html, 'property', 'og:title', titulo)
  html = ponerMeta(html, 'property', 'og:description', descripcion)
  html = ponerMeta(html, 'property', 'og:url', canonical)
  html = ponerMeta(html, 'property', 'og:locale', OG_LOCALES[idioma])
  html = ponerMeta(html, 'property', 'og:locale:alternate', OG_LOCALES[alterno])
  html = ponerMeta(html, 'property', 'og:image', `${DOMINIO}/og-${idioma}.png`)
  html = ponerMeta(html, 'property', 'og:image:alt', titulo)
  html = html.replace(/<link\s+rel="canonical"[\s\S]*?\/?>/i, `<link rel="canonical" href="${canonical}" />`)

  const suEn = idioma === 'en' ? principal.s : equivalenteGuia(principal.s, g, otra)
  const suOtro = equivalenteGuia(principal.s, g, otra)
  const alternas = [
    `<link rel="alternate" hreflang="${idioma}" href="${canonical}" />`,
    `<link rel="alternate" hreflang="${alterno}" href="${DOMINIO}${caminoGuia(alterno, suOtro)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${DOMINIO}${caminoGuia('en', suEn)}" />`
  ].join('\n    ')
  html = html.replace(/<\/head>/i, `  ${alternas}\n  </head>`)

  // Contenido para el buscador: titulo, texto y el menu de la pagina con sus enlaces
  const enlaces = (pg.menu?.items ?? [])
    .filter((it) => it.to.p)
    .map((it) => {
      const r = g.rutas.find((x) => x.p === it.to.p && x.v === (it.to.v ?? 0)) ?? g.rutas.find((x) => x.p === it.to.p)
      return r ? `<li><a href="${caminoGuia(idioma, r.s)}">${sinEtiquetas(it.t)}</a></li>` : ''
    })
    .join('')
  const cuerpo =
    // fuera de la vista (como sr-only): lo leen el buscador y los lectores de pantalla, sin destello al cargar
    `<main style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"><h1>${sinEtiquetas(nombre)}</h1>` +
    parrafos.map((t) => `<p>${sinEtiquetas(t)}</p>`).join('') +
    (enlaces ? `<nav><ul>${enlaces}</ul></nav>` : '') +
    `</main>`
  return html.replace(/<div id="root"><\/div>/i, `<div id="root">${cuerpo}</div>`)
}

// 24-12-2026 TAREA 0008 (webs): las direcciones de la guia en los dos idiomas, dentro del programa (import de
// 'virtual:rutas-guia'), para que ES y EN sean enlaces a la misma pagina sin bajar la guia entera del otro idioma
const MODULO_RUTAS = 'virtual:rutas-guia'
function rutasGuia(): Plugin {
  return {
    name: 'ap3c-rutas-guia',
    resolveId: (id) => (id === MODULO_RUTAS ? `\0${MODULO_RUTAS}` : undefined),
    load: (id) =>
      id === `\0${MODULO_RUTAS}`
        ? `export const RUTAS_GUIA = ${JSON.stringify({ en: leerGuia('en').rutas, es: leerGuia('es').rutas })}`
        : undefined
  }
}

function sitemapDe() {
  const guiaUrls = IDIOMAS.flatMap((idioma) =>
    leerGuia(idioma)
      .rutas.filter((r) => r.v === 0)
      .map((r) => `  <url><loc>${DOMINIO}${caminoGuia(idioma, r.s)}</loc></url>`)
  )
  const urls = IDIOMAS.flatMap((idioma) => [
    // /apps/ abre su primera app: esa direccion ya va en la lista de las apps
    ...SLUGS[idioma].flatMap((_, indice) =>
      indice === APPS ? [] : [`  <url><loc>${DOMINIO}${caminoVideo(idioma, indice)}</loc></url>`]
    ),
    ...SLUGS_APPS[idioma].map(
      (_, sub) => `  <url><loc>${DOMINIO}${caminoVideo(idioma, APPS, sub)}</loc></url>`
    )
  ])
  urls.unshift(...guiaUrls)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

// Genera una carpeta por video y idioma, cada una con su index.html propio.
// Asi GitHub Pages responde 200 con el titulo correcto sin redirigir a nada
function prerenderizar(): Plugin {
  return {
    name: 'ap3c-prerender',
    apply: 'build',
    closeBundle() {
      const salida = join(RAIZ, 'dist')
      const raiz = join(salida, 'index.html')
      const plantilla = readFileSync(raiz, 'utf8')
      let generadas = 0

      for (const idioma of IDIOMAS) {
        SLUGS[idioma].forEach((slug: string, indice: number) => {
          const carpeta = join(salida, idioma, slug)
          mkdirSync(carpeta, { recursive: true })
          writeFileSync(join(carpeta, 'index.html'), paginaDe(plantilla, idioma, indice, indice === APPS ? 0 : null), 'utf8')
          generadas++
        })

        // Las dos apps cuelgan de APPS: /idioma/apps/nombre
        SLUGS_APPS[idioma].forEach((slug: string, sub: number) => {
          const carpeta = join(salida, idioma, SLUGS[idioma][APPS], slug)
          mkdirSync(carpeta, { recursive: true })
          writeFileSync(join(carpeta, 'index.html'), paginaDe(plantilla, idioma, APPS, sub), 'utf8')
          generadas++
        })
      }

      // Las paginas de la guia: /idioma (portada) y /idioma/<slug> de cada pagina y de cada variante
      let deGuia = 0
      const guias = { en: leerGuia('en'), es: leerGuia('es') }
      for (const idioma of IDIOMAS) {
        const otra = guias[idioma === 'es' ? 'en' : 'es']
        for (const ruta of guias[idioma].rutas) {
          const carpeta = ruta.s === '' ? join(salida, idioma) : join(salida, idioma, ruta.s)
          mkdirSync(carpeta, { recursive: true })
          writeFileSync(join(carpeta, 'index.html'), paginaGuia(plantilla, idioma, guias[idioma], otra, ruta), 'utf8')
          deGuia++
        }
        // 09-12-2026 TAREA 0041: las direcciones fijas (/es/privacidad, /en/privacy y las viejas de 12.1 con 13 botones) con la pagina de la guia a la
        // que llevan (slugs.json, «alias»); su canonical es esa pagina
        for (const [alias, destino] of Object.entries(TABLA.alias[idioma])) {
          const ruta = guias[idioma].rutas.find((r) => r.s === destino)
          if (!ruta) throw new Error(`alias ${idioma}/${alias}: no existe la pagina ${destino}`)
          const carpeta = join(salida, idioma, alias)
          mkdirSync(carpeta, { recursive: true })
          writeFileSync(join(carpeta, 'index.html'), paginaGuia(plantilla, idioma, guias[idioma], otra, ruta), 'utf8')
          deGuia++
        }
      }

      // La raiz apunta a la portada de la guia en ingles para no duplicar contenido
      writeFileSync(
        raiz,
        plantilla.replace(
          /<link\s+rel="canonical"[\s\S]*?\/?>/i,
          `<link rel="canonical" href="${DOMINIO}/en/" />`
        ),
        'utf8'
      )

      // Red de seguridad: cualquier direccion inventada carga la web igualmente
      copyFileSync(raiz, join(salida, '404.html'))
      writeFileSync(join(salida, 'sitemap.xml'), sitemapDe(), 'utf8')

      console.log(`ap3c-prerender: ${generadas} paginas de videos, ${deGuia} de la guia, 404.html y sitemap.xml`)
    }
  }
}

export default defineConfig({
  // Dominio propio: el sitio se sirve desde la raiz, no desde /ap3c/
  base: '/',
  plugins: [react(), tailwindcss(), rutasGuia(), prerenderizar()],
  build: {
    outDir: 'dist',
    sourcemap: false
  }
})
