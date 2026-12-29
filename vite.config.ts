// UBICACION: vite.config.ts
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { descripcionEscrita, descripcionGuia, equivalente, nombreGuia, nombreVideo, parrafosGuia, tituloDe } from './src/fichas.ts'
import type { Textos } from './src/fichas.ts'
import type { Destino, Guia, Pagina, Ruta } from './src/guia/tipos.ts'
import { sitemapConFechas } from './sitemap-fechas.ts'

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
  return JSON.parse(crudo) as Textos & {
    videos: Record<string, string>
    apps: Record<string, string>
    eliminar?: { aviso: string }
  }
}

const sinEtiquetas = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Contenido de una pagina dentro de #root, para que el buscador lo lea sin ejecutar nada: titulo, texto y enlaces.
// Va fuera de la vista (como sr-only), sin destello al cargar, y React lo sustituye al arrancar.
// Si la plantilla cambia y no se encuentra #root, se para la compilacion
type EnlaceTexto = { a: string; t: string }
function conContenido(html: string, nombre: string, parrafos: string[], enlaces: EnlaceTexto[]) {
  const hueco = '<div id="root"></div>'
  if (!html.includes(hueco)) throw new Error('ap3c-prerender: falta el #root vacio en index.html')
  const vistos = new Set<string>()
  const lista = enlaces
    .filter((e) => !vistos.has(e.a) && vistos.add(e.a))
    .map((e) => `<li><a href="${e.a}">${sinEtiquetas(e.t)}</a></li>`)
    .join('')
  const cuerpo =
    `<main style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"><h1>${sinEtiquetas(nombre)}</h1>` +
    parrafos.join('') +
    `<nav><ul>${lista}</ul></nav></main>`
  return html.replace(hueco, () => `<div id="root">${cuerpo}</div>`)
}
const parrafo = (t: string) => `<p>${sinEtiquetas(t)}</p>`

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
  const nombreEntero = nombreVideo(nombre, dic)
  const titulo = tituloDe(nombreEntero, dic)
  const clave = sub === null ? SLUGS.en[indice] : SLUGS_APPS.en[sub]
  const descripcion = dic.descripciones[clave]
  if (!descripcion) throw new Error(`ap3c-prerender: falta descripciones.${clave} en ${idioma}.json`)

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
  // Los enlaces, los de su menu en la web: los de la lista de video-tutoriales de la guia (8.3 o, en las apps, 8.3.4)
  const g = leerGuia(idioma)
  const lista = g.paginas.find((x) => x.p === g.especiales[sub === null ? '087_videos' : '087_videos_apps']) as Pagina
  return conContenido(
    html,
    nombreEntero,
    [parrafo(descripcion), ...(aviso ? [`<p><a href="https://t.me/ap3cApp">${sinEtiquetas(aviso)}</a></p>`] : [])],
    [...enlacesMenu(idioma, g, lista), ...enlacesFijos(idioma, dic, g, caminoVideo(alterno, indice, sub))]
  )
}

// ---- 19-11-2026 WEB = GUIA: cada pagina de la guia (public/guia-web/guia-<idioma>.json) tiene su propia
// carpeta dist/<idioma>/<slug>/index.html con su titulo, su descripcion, su canonical, su hreflang (la misma
// pagina en el otro idioma: misma numeracion) y el texto de la pagina dentro de #root, para que el buscador lo
// lea sin ejecutar nada (React lo sustituye al arrancar). /idioma sola es la portada
function leerGuia(idioma: Idioma) {
  return JSON.parse(readFileSync(join(RAIZ, 'public', 'guia-web', `guia-${idioma}.json`), 'utf8')) as Guia
}

const caminoGuia = (idioma: Idioma, slug: string) => (slug === '' ? `/${idioma}/` : `/${idioma}/${slug}/`)

// Direccion de un destino de la guia: otra de sus paginas o un video de esta web; las webs de fuera, null
function caminoDestino(idioma: Idioma, g: Guia, d: Destino) {
  if (d.p) {
    const r = g.rutas.find((x) => x.p === d.p && x.v === (d.v ?? 0)) ?? g.rutas.find((x) => x.p === d.p)
    return r ? caminoGuia(idioma, r.s) : null
  }
  if (!d.url?.startsWith(`${DOMINIO}/`)) return null
  const camino = new URL(d.url).pathname.replace(/\/?$/, '/')
  // /apps/ abre su primera app
  return camino === caminoVideo(idioma, APPS) ? caminoVideo(idioma, APPS, 0) : camino
}

const enlacesDe = (lista: { a: string | null; t: string }[]) => lista.filter((e): e is EnlaceTexto => e.a !== null)

// Los del menu de la pagina; en la portada, los capitulos
function enlacesMenu(idioma: Idioma, g: Guia, pg: Pagina) {
  if (pg.menu === null) return enlacesDe(g.corto.flatMap((t, i) => (t === '' ? [] : [{ a: caminoDestino(idioma, g, { p: g.inicio[i] }), t }])))
  return enlacesDe([
    ...(pg.menu.sinTitulo ? [] : [{ a: caminoDestino(idioma, g, { p: pg.menu.tituloPag }), t: pg.menu.titulo }]),
    ...pg.menu.items.flatMap((it) => [{ a: caminoDestino(idioma, g, it.to), t: it.t }])
  ])
}

// Los de dentro de la pagina (indice, pagina anterior y siguiente...), con el nombre de la pagina a la que llevan
function enlacesPagina(idioma: Idioma, g: Guia, pg: Pagina, dic: Textos) {
  return enlacesDe(
    pg.ln.map((l) => {
      const destino = l.p ? g.paginas.find((x) => x.p === l.p) : undefined
      return { a: caminoDestino(idioma, g, l), t: destino ? nombreGuia(g, destino, dic) : (l.url ?? '') }
    })
  )
}

// Los que estan en todas las paginas: el logo (portada), la privacidad y la misma pagina en el otro idioma
const IDIOMA_EN_TEXTO = { en: 'English', es: 'Español' } as const
function enlacesFijos(idioma: Idioma, dic: Textos, g: Guia, enElOtro: string): EnlaceTexto[] {
  const privacidad = g.rutas.find((r) => r.s === TABLA.alias[idioma][idioma === 'es' ? 'privacidad' : 'privacy'])
  if (!privacidad) throw new Error(`ap3c-prerender: no existe la pagina de la privacidad en ${idioma}`)
  const suya = g.paginas.find((x) => x.p === privacidad.p) as Pagina
  return [
    { a: `/${idioma}/`, t: dic.meta.title },
    { a: caminoGuia(idioma, privacidad.s), t: nombreGuia(g, suya, dic) },
    { a: enElOtro, t: IDIOMA_EN_TEXTO[idioma === 'es' ? 'en' : 'es'] }
  ]
}

function paginaGuia(
  plantilla: string,
  idioma: Idioma,
  g: Guia,
  otra: Guia,
  ruta: Ruta
) {
  const dic = leerDiccionario(idioma)
  const alterno: Idioma = idioma === 'es' ? 'en' : 'es'
  const pg = g.paginas.find((x) => x.p === ruta.p) as Pagina
  // Las variantes (la misma pagina con otro boton del menu en amarillo) apuntan a su pagina principal
  const principal = g.rutas.find((r) => r.p === ruta.p && r.v === 0) ?? ruta
  const canonical = `${DOMINIO}${caminoGuia(idioma, principal.s)}`
  const nombre = nombreGuia(g, pg, dic)
  const titulo = tituloDe(nombre, dic)
  const descripcion = descripcionGuia(pg, dic)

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

  // hreflang: solo si las dos paginas son pareja en los dos sentidos. Un apartado puede ocupar una pagina mas en un
  // idioma que en el otro: a la que sobra no se le pone, porque la otra ya es la pareja de la anterior
  const pareja = equivalente(principal.s, g, otra).s
  const caminoPareja = caminoGuia(alterno, pareja)
  if (equivalente(pareja, otra, g).s === principal.s) {
    const alternas = [
      `<link rel="alternate" hreflang="${idioma}" href="${canonical}" />`,
      `<link rel="alternate" hreflang="${alterno}" href="${DOMINIO}${caminoPareja}" />`,
      `<link rel="alternate" hreflang="x-default" href="${idioma === 'en' ? canonical : `${DOMINIO}${caminoPareja}`}" />`
    ].join('\n    ')
    html = html.replace(/<\/head>/i, `  ${alternas}\n  </head>`)
  }

  const escrita = descripcionEscrita(pg, dic)
  return conContenido(
    html,
    nombre,
    [...parrafosGuia(pg), ...(escrita ? [escrita] : [])].map(parrafo),
    [...enlacesMenu(idioma, g, pg), ...enlacesPagina(idioma, g, pg, dic), ...enlacesFijos(idioma, dic, g, caminoPareja)]
  )
}

// 24-12-2026 TAREA 0008 (webs): las direcciones de la guia en los dos idiomas, dentro del programa (import de
// 'virtual:rutas-guia'), para que ES y EN sean enlaces a la misma pagina sin bajar la guia entera del otro idioma
// 29-12-2026 TAREA 0018: y la version de los datos de cada idioma, sacada de su contenido
const MODULO_RUTAS = 'virtual:rutas-guia'
const versionGuia = (idioma: Idioma) =>
  createHash('sha256').update(readFileSync(join(RAIZ, 'public', 'guia-web', `guia-${idioma}.json`))).digest('hex').slice(0, 10)
function rutasGuia(): Plugin {
  return {
    name: 'ap3c-rutas-guia',
    resolveId: (id) => (id === MODULO_RUTAS ? `\0${MODULO_RUTAS}` : undefined),
    load: (id) =>
      id === `\0${MODULO_RUTAS}`
        ? `export const RUTAS_GUIA = ${JSON.stringify({ en: leerGuia('en').rutas, es: leerGuia('es').rutas })}\nexport const VERSION_GUIA = ${JSON.stringify({ en: versionGuia('en'), es: versionGuia('es') })}`
        : undefined
  }
}

// Cada pagina, con la fecha del ultimo dia que cambio su contenido (sitemap-fechas.ts). En las de la guia cuenta su
// texto y no su imagen: la imagen lleva el total de paginas, y anadir una pondria la fecha de hoy en todas
function sitemapDe(salida: string) {
  const guia = IDIOMAS.flatMap((idioma) =>
    leerGuia(idioma)
      .rutas.filter((r) => r.v === 0)
      .map((r) => caminoGuia(idioma, r.s))
  )
  const videos = IDIOMAS.flatMap((idioma) => [
    // /apps/ abre su primera app: esa direccion ya va en la lista de las apps
    ...SLUGS[idioma].flatMap((_, indice) => (indice === APPS ? [] : [caminoVideo(idioma, indice)])),
    ...SLUGS_APPS[idioma].map((_, sub) => caminoVideo(idioma, APPS, sub))
  ])
  const paginas = [...guia, ...videos].map((camino) => ({
    url: `${DOMINIO}${camino}`,
    html: readFileSync(join(salida, camino, 'index.html'), 'utf8')
  }))
  return sitemapConFechas(RAIZ, salida, paginas)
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

      // La raiz es la portada en ingles, con la direccion oficial de esta para no duplicar contenido
      writeFileSync(raiz, paginaGuia(plantilla, 'en', guias.en, guias.es, guias.en.rutas[0]), 'utf8')

      // Red de seguridad: cualquier direccion inventada carga la web igualmente. Va sin contenido: no es una pagina de verdad
      writeFileSync(
        join(salida, '404.html'),
        plantilla.replace(/<link\s+rel="canonical"[\s\S]*?\/?>/i, `<link rel="canonical" href="${DOMINIO}/en/" />`),
        'utf8'
      )
      writeFileSync(join(salida, 'sitemap.xml'), sitemapDe(salida), 'utf8')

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
