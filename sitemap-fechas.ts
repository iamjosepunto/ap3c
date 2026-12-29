// UBICACION: sitemap-fechas.ts
// Fecha de cada pagina en el sitemap (29-12-2026, TAREA 0015). Google solo hace caso de las fechas si son
// ciertas: cada pagina lleva la del ultimo dia que cambio su contenido, no la del dia en que se publica la web.
// En fechas-sitemap.json esta la huella del contenido de cada pagina y su fecha. Al compilar se calcula otra vez la
// huella: si es la misma, la fecha se queda; si no, la de hoy. Ese archivo se sube con los demas
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

type Fechas = Record<string, { huella: string; fecha: string }>

const dia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())

// Titulo, descripcion, texto e imagenes de la pagina. Se dejan fuera el logo, el menu, la cabecera, el pie y el aviso de
// girar, que son los mismos en todas: si cambian, no ha cambiado el contenido de cada pagina
export function huellaDe(html: string, salida: string, otros: string[] = []) {
  const titulo = /<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? ''
  const descripcion = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html)?.[1] ?? ''
  const cuerpo = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? '')
    .replace(/<div id="gira"[\s\S]*$/i, '')
    .replace(/<(script|style|noscript|svg|nav|header|footer)\b[\s\S]*?<\/\1>/gi, ' ')
  const texto = cuerpo.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  const imagenes = [...cuerpo.matchAll(/<(?:img|source|video)\b[^>]*?\ssrc="(\/[^"?]*)/gi)].map((m) => m[1]).filter((ruta) => !ruta.startsWith('/logo'))
  const suma = createHash('sha256').update([titulo, descripcion, texto].join('\n'))
  for (const archivo of [...new Set([...imagenes, ...otros])].sort()) {
    const ruta = join(salida, decodeURIComponent(archivo))
    if (existsSync(ruta)) suma.update(readFileSync(ruta))
  }
  return suma.digest('hex').slice(0, 16)
}

// paginas: direccion oficial, su HTML ya terminado y, si los tiene, los archivos de donde sale su contenido
export function sitemapConFechas(raiz: string, salida: string, paginas: { url: string; html: string; otros?: string[] }[]) {
  const archivo = join(raiz, 'fechas-sitemap.json')
  const antes = existsSync(archivo) ? (JSON.parse(readFileSync(archivo, 'utf8')) as Fechas) : {}
  const ahora: Fechas = {}
  for (const { url, html, otros } of paginas) {
    const huella = huellaDe(html, salida, otros)
    ahora[url] = antes[url]?.huella === huella ? antes[url] : { huella, fecha: dia() }
  }
  const cambiadas = paginas.filter(({ url }) => ahora[url] !== antes[url]).length
  if (cambiadas) writeFileSync(archivo, JSON.stringify(ahora, null, 2) + '\n', 'utf8')
  console.log(`sitemap: ${paginas.length} paginas, ${cambiadas} con la fecha de hoy`)
  const urls = paginas.map(({ url }) => `  <url><loc>${url}</loc><lastmod>${ahora[url].fecha}</lastmod></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}
