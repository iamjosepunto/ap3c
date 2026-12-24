// UBICACION: src/enlace.ts
import type { MouseEvent } from 'react'

// Atributos de un enlace a otra pagina de la web. Es un enlace de verdad, con su
// direccion: los buscadores lo siguen y con Ctrl o Mayusculas se abre aparte. En un clic
// normal no recarga la web: hace lo que se le pasa en alPulsar
export function enlaceA(camino: string, alPulsar: () => void) {
  return {
    href: camino,
    draggable: false,
    onClick: (e: MouseEvent) => {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      alPulsar()
    }
  }
}
