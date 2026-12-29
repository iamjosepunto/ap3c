// UBICACION: src/guia/GuiaPagina.tsx
// Enseña una pagina de la guia tal cual es en el PDF: su imagen (la zona de contenido; la franja de la izquierda la
// sustituye el menu de la web) y, encima, sus mismos enlaces. 28-12-2026 TAREA 0018 (webs), el administrador: la web y la guia, identicas
import type { AnchorHTMLAttributes } from 'react'
import type { Destino, Pagina } from './tipos'

// Zona de contenido, en las coordenadas de la guia (paginas de 1080 x 2295)
export const X_INI = 291
export const ANCHO = 789
export const ALTO = 2295

// Lo que sobra a cada lado de la pagina, cuando la columna es mas ancha: su primera y su ultima raya, estiradas. Asi
// el amarillo de la guia llega hasta los bordes sin que se note donde acaba la pagina
const LADO = 1200

export default function GuiaPagina({
  pagina,
  idioma,
  enlaceDe,
  titulo
}: {
  pagina: Pagina
  idioma: string
  enlaceDe: (d: Destino) => AnchorHTMLAttributes<Element> & { href: string }
  titulo: string
}) {
  const imagen = `/guia-web/pag/${idioma}/${pagina.p}.webp`
  return (
    <svg
      viewBox={`${X_INI} 0 ${ANCHO} ${ALTO}`}
      // Sin desplazamiento vertical: la pagina entera cabe en la columna, arriba y centrada
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMin meet"
      role="group" // lleva enlaces dentro: como «img», los lectores de pantalla no los verian
      aria-label={titulo}
      className="block h-full w-full bg-amarillo"
    >
      {[0, ANCHO - 1].map((raya) => (
        <svg key={raya} x={raya ? X_INI + ANCHO - 1 : X_INI - LADO + 1} y={0} width={LADO} height={ALTO} viewBox={`${raya} 0 1 ${ALTO}`} preserveAspectRatio="none">
          <image href={imagen} width={ANCHO} height={ALTO} />
        </svg>
      ))}
      <image href={imagen} x={X_INI} y={0} width={ANCHO} height={ALTO} />
      {pagina.ln.map((l, i) => (
        <a key={`ln${i}`} {...enlaceDe(l)} aria-label={l.t || l.url || titulo}>
          <rect x={l.x} y={l.y} width={l.w} height={l.h} fill="transparent" className="cursor-pointer hover:fill-[rgba(243,235,218,0.08)]">
            <title>{l.url ?? ''}</title>
          </rect>
        </a>
      ))}
    </svg>
  )
}
