// UBICACION: src/guia/tipos.ts
// Datos de la guia para la web (public/guia-web/guia-<idioma>.json): por pagina, su menu lateral (el mismo que la
// franja de la guia), su texto y sus enlaces, en las coordenadas de la guia (pagina de 1080 x 2295). El dibujo de la
// pagina es el del PDF: public/guia-web/pag/<idioma>/<pagina>.webp (28-12-2026 TAREA 0018, el administrador)

// Destino de un enlace: otra pagina (p) y su variante (v: la misma pagina con otro boton del menu en
// amarillo), o una direccion web (url)
export type Destino = { p?: number; v?: number; url?: string }

export type ItemMenu = { t: string; to: Destino; yo: boolean; pags: number[] }

export type Menu = {
  volver: Destino // 23-11: VOLVER lleva a una variante de su pagina (el boton del que vienes, en amarillo)
  tituloPag: number
  sinTitulo: boolean
  titulo: string
  items: ItemMenu[]
}

export type Enlace = { x: number; y: number; w: number; h: number; t?: string } & Destino // t: el texto que tiene debajo

export type Pagina = {
  n: string
  p: number
  cap: number
  etiq: string
  slug: string
  menu: Menu | null
  menuSeccion?: Menu // 29-12-2026 TAREA 0018: el primer apartado de una seccion que tiene subapartados (2.1 y 7.1): el menu de la seccion, el que se ve al entrar en ella o al llegar con VOLVER (variante 100)
  tx: string[] // su texto, por parrafos
  ln: Enlace[]
  vars: number[]
  nombre?: string // paginas con menu sin opcion marcada (8.2, 8.2.3, 8.3.3): el nombre del boton que lleva a ella; indice general: «ÍNDICE (2/6)»
  soloNum?: boolean // la franja de la guia enseña sus opciones solo con su numero (no caben con nombre)
}

export type Ruta = { s: string; p: number; v: number }

export type Guia = {
  lang: string
  paginas: Pagina[]
  rutas: Ruta[] // direccion de cada pagina y de cada variante (la primera, '', es la portada)
  corto: string[] // nombre corto de cada capitulo (el de la franja de la guia)
  inicio: number[] // pagina en que empieza cada capitulo
  capContacto?: number // 21-11: capitulo del menu de CONTACTO (boton de Telegram); antes, 12 fijo
  especiales: Record<string, number> // 01_portada, 087_videos (8.3 VIDEO-TUTORIALES), 087_videos_apps
  // Puntos de corte (guion invisible) de las palabras del menu: Chrome no parte con guion las palabras en
  // MAYUSCULAS en ingles, y en el menu estrecho del movil salia «FOURTEE / N»
  guiones?: Record<string, string>
}
