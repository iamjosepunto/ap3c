// UBICACION: src/guia/tipos.ts
// Datos de la guia para la web (public/guia-web/<idioma>.json). Los saca del generador de la guia en PDF
// t21/web/leer.py: por pagina, su menu lateral (el mismo que la franja de la guia) y su contenido, en las
// coordenadas de la guia (pagina de 1080 x 2295; el contenido va de X = 300 a 1066)

export type Rgb = [number, number, number]

// Destino de un enlace: otra pagina (p) y su variante (v: la misma pagina con otro boton del menu en
// amarillo), o una direccion web (url)
export type Destino = { p?: number; v?: number; url?: string }

// 04-12 TAREA 0033: nx, ny = centro del numero de la marca, donde lo puso la guia (sitio libre mas cercano, fuera del recuadro)
export type Marca = { x: number; y: number; w: number; h: number; n: number; nx?: number; ny?: number }

export type Elemento =
  | { k: 't'; x: number; y: number; e: number; c: Rgb; s: string; paso?: number; b?: number }
  | { k: 'b'; x: number; y: number; w: number; h: number; e: number; c: Rgb; s: string; ls?: string[]; paso?: number } // 04-12 TAREA 0033: ls/paso = boton de varias lineas (<< PÁGINA / ANTERIOR...)
  | { k: 'k'; x: number; y: number; w: number; h: number; f: Rgb; b: Rgb }
  | { k: 'f'; x: number; y: number; w: number; h: number; a: number; c: Rgb }
  | { k: 'x'; x: number; y: number; w: number; h: number; c: Rgb; lit?: number } // lit: color real (la mano de CÓMO USAR)
  | { k: 'l'; x1: number; y1: number; x2: number; y2: number; g: number; c: Rgb }
  | { k: 'c'; x: number; y: number; r: number; c: Rgb; lit?: number }
  | { k: 'a'; x: number; y: number; r: number; g: number; c: Rgb }
  | { k: 'g'; x: number; y: number; s: number }
  | { k: 'i'; x: number; y: number; n: number }
  // 04-12 TAREA 0033: simbolos de la guia: E estrella y V vineta (x, y = celda de la letra, z = 2 x escala); I insignia con flecha (x, y = centro, z = radio)
  | { k: 'y'; s: 'E' | 'V' | 'I'; x: number; y: number; z: number }
  | { k: 'q'; x: number; y: number; w: number; h: number; cap: string } // imagen suelta (iconos de las apps)
  | {
      k: 'm'
      x: number
      y: number
      w: number
      h: number
      cap: string
      sx: number
      sy: number
      sw: number
      sh: number
      marks: Marca[]
    }

export type ItemMenu = { t: string; to: Destino; yo: boolean; pags: number[] }

export type Menu = {
  volver: Destino // 23-11: VOLVER lleva a una variante de su pagina (el boton del que vienes, en amarillo)
  tituloPag: number
  sinTitulo: boolean
  titulo: string
  items: ItemMenu[]
}

export type Enlace = { x: number; y: number; w: number; h: number } & Destino

export type Pagina = {
  n: string
  p: number
  cap: number
  etiq: string
  slug: string
  w?: number // ancho del contenido en las coordenadas de la guia; sin el, 766
  menu: Menu | null
  el: Elemento[]
  am?: Record<string, Elemento[]> // 23-11: por variante v >= 300, la fila del indice en amarillo
  ln: Enlace[]
  vars: number[]
  nombre?: string // paginas con menu sin opcion marcada (8.2, 8.2.3, 8.3.3): el nombre del boton que lleva a ella; indice general: «ÍNDICE (2/6)»
  soloNum?: boolean // la franja de la guia enseña sus opciones solo con su numero (no caben con nombre)
}

export type Ruta = { s: string; p: number; v: number }

export type Guia = {
  lang: string
  paginas: Pagina[]
  caps: string[]
  rutas: Ruta[] // direccion de cada pagina y de cada variante (la primera, '', es la portada)
  corto: string[] // nombre corto de cada capitulo (el de la franja de la guia)
  inicio: number[] // pagina en que empieza cada capitulo
  capContacto?: number // 21-11: capitulo del menu de CONTACTO (boton de Telegram); antes, 12 fijo
  especiales: Record<string, number> // 01_portada, 087_videos (8.3 VIDEO-TUTORIALES), 087_videos_apps
  // Puntos de corte (guion invisible) de las palabras del menu: Chrome no parte con guion las palabras en
  // MAYUSCULAS en ingles, y en el menu estrecho del movil salia «FOURTEE / N»
  guiones?: Record<string, string>
}
