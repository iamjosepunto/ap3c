// UBICACION: src/guia/GuiaPagina.tsx
// Pinta una pagina de la guia con el aspecto de la web: lo mismo y en el mismo sitio que en la guia en PDF
// (textos, recuadros, pantallas de la app con sus señales numeradas, enlaces), pero con los colores y la letra
// de la web. Todo va en un SVG con las coordenadas de la guia, asi escala a cualquier tamaño sin descolocarse
import type { AnchorHTMLAttributes } from 'react'
import type { Destino, Elemento, Enlace, Pagina, Rgb } from './tipos'

// Zona de contenido de la guia (la franja de la izquierda la sustituye el menu de la web)
export const X_INI = 300
export const ANCHO = 766

// Colores de la guia -> colores de la web (src/index.css). La guia es amarilla con letra azul oscuro; la web
// es azul oscuro con letra crema
const clave = (c: Rgb) => c.join(',')
// 06-12 TAREA 0036 el administrador: la web con los colores de la guia («Toda la web»): cada color tal cual
const TEXTO: Record<string, string> = {}
const RELLENO: Record<string, string> = {}
const BORDE: Record<string, string> = {}
const rgb = (c: Rgb) => `rgb(${c[0]},${c[1]},${c[2]})`
const colTexto = (c: Rgb) => TEXTO[clave(c)] ?? rgb(c)
const colRelleno = (c: Rgb) => RELLENO[clave(c)] ?? rgb(c)
const colBorde = (c: Rgb) => BORDE[clave(c)] ?? rgb(c)
const SEÑAL = '#e53935'

// Letra de pixeles de la guia: cada letra avanza 9 x escala y mide 7 x escala de alto. En la web, IBM Plex Mono
// con el mismo ancho total (textLength) y la altura de las mayusculas un poco mayor, centrada en la misma linea
const tam = (e: number) => 11.5 * e
const base = (y: number, e: number) => y + 7.5 * e
const anchoTexto = (s: string, e: number, paso?: number) =>
  paso ? paso * (s.length - 1) + 6 * e : 9 * e * s.length - 3 * e

function Insignia({ cx, cy, n }: { cx: number; cy: number; n: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={25} fill="#ffffff" />
      <circle cx={cx} cy={cy} r={21} fill={SEÑAL} />
      <text x={cx} y={cy + 11} fontSize={tam(3)} textAnchor="middle" fill="#ffffff" className="font-mono" fontWeight={600}>
        {n}
      </text>
    </g>
  )
}

// 04-12 TAREA 0033: simbolos de la guia (Pagina.cs Estrella, Vineta, VinetaC), con la misma forma y en el mismo sitio:
// estrella de 5 puntas y circulo con flecha blanca «>», en el azul de los botones de la web
const AZUL_SIMBOLO = '#2196f3' // 06-12 TAREA 0036: AZUL de la guia
function Vineta({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const s = r / 5.2
  const a = Math.round(1.6 * s), b = Math.round(2.6 * s), g = Math.max(3, Math.round(0.9 * s))
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={AZUL_SIMBOLO} />
      <polyline points={`${cx - a + 1},${cy - b} ${cx + a + 1},${cy} ${cx - a + 1},${cy + b}`} fill="none" stroke="#ffffff" strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}
function Simbolo({ e }: { e: { s: 'E' | 'V' | 'I'; x: number; y: number; z: number } }) {
  if (e.s === 'I') return <Vineta cx={e.x} cy={e.y} r={e.z} />
  const s = e.z / 2, cx = e.x + 4.5 * s, cy = e.y + 5 * s
  if (e.s === 'V') return <Vineta cx={Math.round(cx)} cy={Math.round(cy)} r={Math.round(5.2 * s)} />
  const R = 5.4 * s, r = R * 0.42
  const pts = Array.from({ length: 10 }, (_, k) => {
    const an = Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 === 0 ? R : r
    return `${cx + rr * Math.cos(an)},${cy - rr * Math.sin(an)}`
  }).join(' ')
  return <polygon points={pts} fill={AZUL_SIMBOLO} />
}

// Letra blanca o dorada encima de un relleno que en la web es dorado (franjas de las categorias, 2.2.2): en
// azul oscuro, que sobre dorado apenas se lee
const DORADO = '#e3a94a'
type Caja = { x: number; y: number; w: number; h: number }
function cajasDoradas(p: Pagina): Caja[] {
  const r: Caja[] = []
  for (const e of p.el) {
    if ((e.k === 'x' || e.k === 'f') && colRelleno(e.c) === DORADO) r.push({ x: e.x, y: e.y, w: e.k === 'f' ? e.a : e.w, h: e.h })
    else if (e.k === 'k' && colRelleno(e.f) === DORADO) r.push(e)
  }
  return r
}
const sobreDorado = (cajas: Caja[], x: number, y: number) =>
  cajas.some((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h)

function Dibujo({ e, idx, dorado }: { e: Elemento; idx: number; dorado: Caja[] }) {
  switch (e.k) {
    case 't': {
      const w = anchoTexto(e.s, e.e, e.paso)
      const blancoSobreDorado =
        (clave(e.c) === '255,255,255' || colTexto(e.c) === DORADO) && sobreDorado(dorado, e.x + 2, e.y + 3 * e.e)
      return (
        <text
          x={e.x}
          y={base(e.y, e.e)}
          fontSize={tam(e.e)}
          fill={(e as { am?: number }).am ? '#0d3f6e' : blancoSobreDorado ? '#0b1425' : colTexto(e.c)}
          fontWeight={e.b || e.paso ? 600 : 400}
          className="font-mono"
          xmlSpace="preserve"
          {...(e.s.length > 1 ? { textLength: w, lengthAdjust: 'spacingAndGlyphs' } : {})}
        >
          {e.s}
        </text>
      )
    }
    case 'b': {
      if (e.ls && e.paso) {
        // 04-12 TAREA 0033: boton de varias lineas, cada una centrada, con el paso de la guia (BotonLineas)
        const bl = 10 * e.e + e.paso * (e.ls.length - 1)
        const t0 = e.y + (e.h - bl) / 2 + 3
        return (
          <g>
            <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={8} fill={colRelleno(e.c)} stroke="#f3ebda" strokeOpacity={0.35} strokeWidth={2} />
            <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={8} fill="url(#relieve)" />
            {e.ls.map((l, i) => (
              <text
                key={i}
                x={e.x + e.w / 2}
                y={t0 + i * e.paso! + 9 * e.e}
                fontSize={tam(e.e)}
                textAnchor="middle"
                fill="#ffffff" // 06-12 TAREA 0036: letra blanca, como en la guia
                fontWeight={600}
                className="font-mono"
                xmlSpace="preserve"
                {...(l.length > 1 ? { textLength: Math.min(anchoTexto(l, e.e), e.w - 8), lengthAdjust: 'spacingAndGlyphs' } : {})}
              >
                {l}
              </text>
            ))}
          </g>
        )
      }
      const w = Math.min(anchoTexto(e.s, e.e), e.w - 8)
      return (
        <g>
          <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={8} fill={(e as { am?: number }).am ? '#fecd07' : colRelleno(e.c)} stroke="#f3ebda" strokeOpacity={0.35} strokeWidth={2} />
          <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={8} fill="url(#relieve)" />
          <text
            x={e.x + e.w / 2}
            y={e.y + e.h / 2 + 4 * e.e}
            fontSize={tam(e.e)}
            textAnchor="middle"
            fill={(e as { am?: number }).am ? '#0d3f6e' : '#ffffff'} // 06-12 TAREA 0036: letra blanca, como en la guia
            fontWeight={600}
            className="font-mono"
            {...(e.s.length > 1 ? { textLength: w, lengthAdjust: 'spacingAndGlyphs' } : {})}
          >
            {e.s}
          </text>
        </g>
      )
    }
    case 'k':
      return <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={12} fill={(e as { am?: number }).am ? '#fecd07' : colRelleno(e.f)} stroke={colBorde(e.b)} strokeWidth={3} />
    case 'f':
      return <rect x={e.x} y={e.y} width={e.a} height={e.h} rx={4} fill={colRelleno(e.c)} />
    case 'x':
      return <rect x={e.x} y={e.y} width={e.w} height={e.h} fill={e.lit ? rgb(e.c) : colRelleno(e.c)} />
    case 'l':
      return <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={colBorde(e.c)} strokeWidth={e.g} />
    case 'c':
      return <circle cx={e.x} cy={e.y} r={e.r} fill={e.lit ? rgb(e.c) : colRelleno(e.c) /* 06-12 TAREA 0036: su color de la guia */} />
    case 'a':
      return <circle cx={e.x} cy={e.y} r={e.r - e.g / 2} fill="none" stroke={colRelleno(e.c)} strokeWidth={e.g} />
    case 'g':
      return <image href="/logo-app-place.webp" x={e.x} y={e.y} width={e.s} height={e.s} />
    case 'i':
      return <Insignia cx={e.x} cy={e.y} n={e.n} />
    case 'y':
      return <Simbolo e={e} />
    case 'q':
      return <image href={`/guia-web/cap/${e.cap}.webp`} x={e.x} y={e.y} width={e.w} height={e.h} preserveAspectRatio="none" />
    case 'm': {
      const clip = `pant-${idx}`
      return (
        <g>
          {/* el movil: marco oscuro, altavoz, camara y boton, como en la guia */}
          <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={28} fill="#1c1c20" stroke="#000000" strokeWidth={5} />
          <rect x={e.x + e.w / 2 - 40} y={e.y + 20} width={80} height={8} rx={4} fill="#46464c" />
          <circle cx={e.x + e.w / 2 + 60} cy={e.y + 24} r={6} fill="#46464c" />
          <circle cx={e.x + e.w / 2} cy={e.y + e.h - 27} r={13} fill="#46464c" />
          <clipPath id={clip}>
            <rect x={e.sx} y={e.sy} width={e.sw} height={e.sh} />
          </clipPath>
          <image
            href={`/guia-web/cap/${e.cap}.webp`}
            x={e.sx}
            y={e.sy}
            width={e.sw}
            height={e.sh}
            preserveAspectRatio="none"
            clipPath={`url(#${clip})`}
          />
          {e.marks.map((m, i) => (
            <rect key={`r${i}`} x={m.x - 2} y={m.y - 2} width={m.w + 4} height={m.h + 4} fill="none" stroke={SEÑAL} strokeWidth={5} />
          ))}
          {e.marks
            .filter((m) => m.n > 0)
            .map((m, i) => (
              <Insignia
                key={`n${i}`}
                cx={m.nx ?? Math.min(Math.max(m.x - 4, e.sx + 26), e.sx + e.sw - 26)}
                cy={m.ny ?? Math.max(m.y - 4, e.sy + 26)}
                n={m.n}
              />
            ))}
        </g>
      )
    }
  }
}

// Alto que ocupa de verdad la pagina: asi no queda un hueco grande debajo
function altoDe(p: Pagina) {
  let fin = 0
  for (const e of p.el) {
    if (e.k === 'l') fin = Math.max(fin, e.y1, e.y2)
    else if (e.k === 't') fin = Math.max(fin, e.y + 8 * e.e)
    else if ('h' in e) fin = Math.max(fin, e.y + e.h)
    else if ('r' in e) fin = Math.max(fin, e.y + e.r)
    else if (e.k === 'g') fin = Math.max(fin, e.y + e.s)
    else if (e.k === 'i') fin = Math.max(fin, e.y + 25)
    else if (e.k === 'y') fin = Math.max(fin, e.s === 'I' ? e.y + e.z : e.y + 5 * e.z)
  }
  return Math.min(2295, fin + 40)
}

// Nombre de un enlace para el buscador y los lectores de pantalla: el texto de la guia que tiene debajo
function nombreEnlace(p: Pagina, l: Enlace) {
  const dentro = (x: number, y: number) => x >= l.x - 4 && x <= l.x + l.w && y >= l.y - 4 && y <= l.y + l.h
  return p.el
    .flatMap((e) => ((e.k === 't' || e.k === 'b') && dentro(e.x, e.y) ? [e.k === 'b' && e.ls ? e.ls.join(' ') : e.s] : []))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function GuiaPagina({
  pagina,
  enlaceDe,
  titulo,
  v = 0
}: {
  pagina: Pagina
  enlaceDe: (d: Destino) => AnchorHTMLAttributes<Element> & { href: string }
  titulo: string
  v?: number // 23-11: variante (v >= 300: la fila del indice de la seccion de la que vienes, en amarillo)
}) {
  // 24-12-2026: las paginas con ancho propio (w) llenan el hueco entero, de lado a lado (proporcion 720 x 1606)
  const ancho = pagina.w ?? ANCHO
  const alto = pagina.w ? Math.max(altoDe(pagina), Math.round((pagina.w * 1606) / 720)) : altoDe(pagina)
  const dorado = cajasDoradas(pagina)
  return (
    <svg
      viewBox={`${X_INI} 0 ${ancho} ${alto}`}
      // 19-11 21:53 el administrador: sin desplazamiento vertical. La pagina entera cabe en la columna (se escala
      // a lo que quepa, arriba y centrada), sin quitar nada
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMin meet"
      role="group" // lleva enlaces dentro: como «img», los lectores de pantalla no los verian
      aria-label={titulo}
      className="block h-full w-full select-text"
      style={{ background: 'linear-gradient(#fedb4e, #fed016 45%, #fecd07)' }} // el amarillo de la guia, hasta los bordes
    >
      {/* 06-12 TAREA 0036 el administrador: la pagina con el fondo amarillo de la guia (su degradado: mas claro arriba) */}
      <defs>
        {/* 06-12 13:51 TAREA 0036 el administrador: botones en 3D (luz arriba, sombra abajo), encima de su color */}
        <linearGradient id="relieve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.4} />
          <stop offset="0.18" stopColor="#ffffff" stopOpacity={0.08} />
          <stop offset="0.6" stopColor="#000000" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.32} />
        </linearGradient>
      </defs>
      {pagina.el.map((e, i) => (
        <Dibujo key={i} e={e} idx={i} dorado={dorado} />
      ))}
      {(pagina.am?.[String(v)] ?? []).map((e, i) => (
        <Dibujo key={`am${i}`} e={e} idx={i} dorado={dorado} />
      ))}
      {pagina.ln.map((l, i) => (
        <a key={`ln${i}`} {...enlaceDe(l)} aria-label={nombreEnlace(pagina, l) || l.url || titulo}>
          <rect
            x={l.x}
            y={l.y}
            width={l.w}
            height={l.h}
            fill="transparent"
            className="cursor-pointer hover:fill-[rgba(243,235,218,0.08)]"
          >
            <title>{l.url ?? ''}</title>
          </rect>
        </a>
      ))}
    </svg>
  )
}
