// UBICACION: src/App.tsx
// 19-11-2026 WEB = GUIA: la web es un reflejo exacto de la guia de App Place (menu lateral por niveles y
// contenido de cada pagina, en español e ingles), con el aspecto de siempre. Menu extra: GUIA APP PLACE (abre
// el PDF de la guia en el idioma activo). Los video-tutoriales se ven aqui mismo, como antes, desde sus botones
// de la guia (8.2 y 8.3) o desde sus direcciones de siempre (/es/requisitos...)
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './components/LanguageSwitcher'
import type { SupportedLanguage } from './i18n'
import i18next from './i18n'
import { APPS, SLUGS, SLUGS_APPS, esIdiomaValido, leerRuta, leerRutaGuia, rutaDe, rutaGuia } from './rutas'
import { enlaceA } from './enlace'
import { RUTAS_GUIA, VERSION_GUIA } from 'virtual:rutas-guia'
import GuiaPagina from './guia/GuiaPagina'
import { descripcionGuia, equivalente, nombreGuia, nombreVideo, tituloDe } from './fichas'
import type { Textos } from './fichas'
import type { Destino as DestinoGuia, Guia, Pagina } from './guia/tipos'

const VELOCIDADES = [1, 1.5, 2, 3, 4]

// 09-12-2026 TAREA 0041: el video-tutorial ELIMINAR CUENTA (/es/eliminar-cuenta, /en/delete-account) lleva arriba
// del todo como pedir el borrado sin la app (lo exige Google Play)
const ELIMINAR_CUENTA = SLUGS.en.indexOf('delete-account')

const PORTADAS: Record<SupportedLanguage, string[]> = {
  // El numero del archivo es el del tutorial, que empieza en 1, no en 0
  en: Array.from({ length: 12 }, (_, i) => `/portada-${String(i + 1).padStart(2, '0')}-en.webp`),
  es: Array.from({ length: 12 }, (_, i) => `/portada-${String(i + 1).padStart(2, '0')}-es.webp`)
}

// Las dos apps llevan su portada por nombre y no por numero: asi no hay que
// rehacerlas si algun dia cambia la posicion de APPS en la lista
const PORTADAS_APPS: Record<SupportedLanguage, string[]> = {
  en: ['/portada-03-1-en.webp', '/portada-03-2-en.webp'],
  es: ['/portada-03-1-es.webp', '/portada-03-2-es.webp']
}

// La portada depende del idioma activo; un idioma inesperado cae al ingles
function portadaDe(idioma: string, indice: number, sub: number | null) {
  const lang = (PORTADAS[idioma as SupportedLanguage] ? idioma : 'en') as SupportedLanguage
  return sub === null ? PORTADAS[lang][indice] : PORTADAS_APPS[lang][sub]
}

// Salvo EMPEZAR, todos los puntos comparten el mismo video de relleno
const EN_OBRAS = '/video-construccion.mp4'

// Aire entre el borde derecho del video y el pie, que se apoya en el
const SEPARACION = 5

// En escritorio el <nav> lleva 12 px de relleno izquierdo, asi que los botones
// empiezan ahi y no en el borde del menu. El logo y el eslogan de cabecera se
// desplazan lo mismo para alinearse con el recuadro del boton. Medido en
// pantalla: menu en 143, boton en 155
const SANGRIA_CABECERA = 12

// Ancho del logo, del eslogan y de los botones en tableta en horizontal: el tumbada:w-[200px] de los tres
const ANCHO_TUMBADA = 200

// Ancho de los botones en el movil (el --col de la pagina: lo que deja libre la pagina de la guia) y letra con la que empieza su menu: la que deja una palabra de
// nueve letras en una linea, hasta 14,5px. Si los botones no caben de alto, el menu la baja
const anchoColumna = (prop: number) => Math.max(70, window.innerWidth - (window.innerHeight - 116) * prop)
const escalaMovil = (prop: number) => Math.floor((Math.min(14.5, (anchoColumna(prop) - 9) / (9 * 0.58)) / 10.56) * 100) / 100

// Tutoriales ya grabados, por numero de tutorial. Cada uno con su archivo por
// idioma; los que faltan usan el video de construccion. Anadir uno nuevo es
// anadir una linea aqui
const GRABADOS: Record<number, Record<SupportedLanguage, string>> = {
  1: {
    en: '/Tutorial_1_Requisitos_EN_reducido.mp4',
    es: '/Tutorial_1_Requisitos_ES_reducido.mp4'
  },
  2: {
    en: '/Tutorial_2_Empezar_EN_reducido.mp4',
    es: '/Tutorial_2_Empezar_ES_reducido.mp4'
  },
  // El 3 es APPs, que solo es un enlace al submenu y no tiene tutorial
  4: {
    en: '/Tutorial_4_Cambiar_idioma_EN_reducido.mp4',
    es: '/Tutorial_4_Cambiar_idioma_ES_reducido.mp4'
  },
  5: {
    en: '/Tutorial_5_Subir_una_imagen_EN_reducido.mp4',
    es: '/Tutorial_5_Subir_una_imagen_ES_reducido.mp4'
  },
  6: {
    en: '/Tutorial_6_Cambiar_imagen_de_perfil_EN_reducido.mp4',
    es: '/Tutorial_6_Cambiar_imagen_de_perfil_ES_reducido.mp4'
  },
  7: {
    en: '/Tutorial_7_Cambiar_nickname_EN_reducido.mp4',
    es: '/Tutorial_7_Cambiar_nickname_ES_reducido.mp4'
  },
  8: {
    en: '/Tutorial_8_Ubicacion_EN_reducido.mp4',
    es: '/Tutorial_8_Ubicacion_ES_reducido.mp4'
  },
  9: {
    en: '/Tutorial_9_Cerrar_sesion_EN_reducido.mp4',
    es: '/Tutorial_9_Cerrar_sesion_ES_reducido.mp4'
  },
  11: {
    en: '/Tutorial_11_Contacto_EN_reducido.mp4',
    es: '/Tutorial_11_Contacto_ES_reducido.mp4'
  },
  12: {
    en: '/Tutorial_12_Eliminar_cuenta_EN_reducido.mp4',
    es: '/Tutorial_12_Eliminar_cuenta_ES_reducido.mp4'
  }
}

// Tutoriales ya grabados de las apps. La clave es el numero de tutorial: el del
// punto APPS mas la posicion de la app dentro de APPS, asi 3.1 es Love & Friends
// y 3.2 es Languages. Las que faltan usan el video de construccion
const GRABADOS_APPS: Record<string, Record<SupportedLanguage, string>> = {
  '3.2': {
    en: '/Tutorial_3.2_Languages_EN_reducido.mp4',
    es: '/Tutorial_3.2_Languages_ES_reducido.mp4'
  }
}

// El video depende del idioma y del punto activo; dentro de APPS se busca por
// numero de tutorial y la app que aun no tiene el suyo usa el de construccion
function videoDe(idioma: string, indice: number, sub: number | null) {
  const grabado = sub === null ? GRABADOS[indice + 1] : GRABADOS_APPS[`${indice + 1}.${sub + 1}`]
  if (!grabado) return EN_OBRAS
  return grabado[esIdiomaValido(idioma) ? idioma : 'en']
}

// El PDF de la guia de cada idioma (public/guia)
const PDF_GUIA: Record<SupportedLanguage, string> = {
  es: '/guia/Guia_de_App_Place_ES.pdf',
  en: '/guia/App_Place_Guide_EN.pdf'
}

function reloj(segundos: number) {
  const m = Math.floor(segundos / 60)
  const s = Math.floor(segundos % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const OG_LOCALES: Record<string, string> = {
  es: 'es_ES',
  en: 'en_US'
}

// La direccion manda sobre el idioma guardado: entrar en /es/... deja la web
// en espanol. Se resuelve antes del primer render para que no haya parpadeo.
// Primero las direcciones de los videos de siempre; si no, una pagina de la guia
const RUTA_INICIAL = leerRuta(window.location.pathname)
const RUTA_GUIA_INICIAL = RUTA_INICIAL ? null : leerRutaGuia(window.location.pathname)
if (RUTA_INICIAL) void i18next.changeLanguage(RUTA_INICIAL.idioma)
else if (RUTA_GUIA_INICIAL) void i18next.changeLanguage(RUTA_GUIA_INICIAL.idioma)

// La presentacion solo tiene sentido al entrar por la portada, sea por la raiz o
// por la de un idioma (/es/, /en/): si la direccion ya apunta a otra pagina, quien
// llega viene a verla y estorbaria. Y una sola vez por sesion del navegador, no en
// cada recarga
const CLAVE_INTRO = 'ap3c.intro'
const EN_PORTADA = /^\/((es|en)\/?)?$/.test(window.location.pathname)

function tocaPresentacion() {
  if (!EN_PORTADA) return false
  try {
    return window.sessionStorage.getItem(CLAVE_INTRO) === null
  } catch {
    // Navegacion privada con el almacen bloqueado: mejor ensenarla que fallar
    return true
  }
}

// Puntos de corte de una palabra en espanol: delante de la ultima consonante que precede a cada
// vocal, sin separar los grupos inseparables (pr, bl, ch, ll...) ni dos vocales, y dejando al
// menos dos letras a cada lado
function silabas(palabra: string) {
  return palabra
    .replace(
      /([aeiouáéíóúü])([^aeiouáéíóúü]*?)((?:[pbcgf][rl]|[dt]r|ch|ll|rr|qu|[^aeiouáéíóúü])(?=[aeiouáéíóúü]))/gi,
      '$1$2\u00ad$3'
    )
    .replace(/^(.)\u00ad/, '$1')
    .replace(/\u00ad(.)$/, '$1')
}

// Palabras del menu en ingles que no estan en los cortes de la guia
const CORTES_EN: Record<string, string> = {
  CONSTRUCTION: 'CON\u00adSTRUC\u00adTION',
  SCREENSAVER: 'SCREEN\u00adSAVER',
  COMMISSION: 'COM\u00adMIS\u00adSION'
}

// Los botones del menu comparten aspecto: se saca aqui para no repetir las clases.
// Con pocos botones no crecen: conservan el alto de una fila de doce
// Letra con la que un texto cabe en una linea del boton, en el movil (index.css, web-una-linea): cada letra ocupa 0,546 de su tamaño
const unaLinea = (texto: string) =>
  ({ '--linea': `calc((var(--col) - 9px) / ${(texto.length * 0.546).toFixed(2)})` }) as CSSProperties

function claseBoton(activo: boolean, creciendo = true, ultimo = false) {
  return [
    // Sin redondear: van justo del borde de la pantalla al borde de la pagina (28-12-2026 TAREA 0018, el administrador)
    'flex cursor-pointer items-center px-[3px] py-[3px] text-left font-mono text-[length:calc(0.66rem*var(--esc,1))] uppercase leading-[1.1] tracking-[-0.02em]',
    creciendo ? 'flex-1' : 'flex-none min-h-[calc(100%/12)]',
    // En tableta en vertical, la letra con la que el nombre mas largo de la portada llena el boton de 220px
    'tableta:px-2 tableta:py-1 tableta:leading-tight tableta:text-[length:calc(1rem*var(--esc,1))] tableta:tracking-[0.02em]',
    'transition-colors pc:leading-tight pc:px-3 pc:py-[calc(0.5rem*var(--rel,1))] pc:text-[length:calc(1.05rem*var(--esc,1))] pc:tracking-[var(--sep,0.14em)]',
    // Solo linea superior: la inferior de cada boton y la superior del siguiente
    // se sumarian y darian 2 px entre botones y 1 px en los extremos. El ultimo
    // cierra la lista por abajo
    'border-l-[3px] border-t border-t-crema',
    // 06-12 13:51 TAREA 0036 el administrador: botones en 3D (luz arriba, sombra abajo, como los de la guia), sin cambiar tamaños
    // 28-12-2026 TAREA 0018, el administrador: con su canto tambien a la derecha
    'shadow-[inset_0_3px_0_rgb(255_255_255/0.35),inset_0_-4px_0_rgb(0_0_0/0.28),inset_-2px_0_0_var(--canto)]',
    ultimo ? 'border-b border-b-crema' : '',
    activo
      ? '[--canto:#a87f00] border-l-accent bg-amarillo text-franja' // 06-12 TAREA 0036: como en la guia: el elegido en amarillo con letra azul marino
      : '[--canto:#005c47] border-l-transparent bg-esmeralda text-white hover:border-l-accent' // y los demas en verde esmeralda con letra blanca
  ].join(' ')
}

function setMeta(selector: string, content: string) {
  const tag = document.head.querySelector<HTMLMetaElement>(selector)
  if (tag) tag.content = content
}

// Donde esta la web: una pagina de la guia (p y su variante v) o un video-tutorial (con la pagina de la guia
// desde la que se abrio: su menu es el que se ve al lado)
type Vista =
  | { modo: 'guia'; p: number; v: number }
  | { modo: 'video'; indice: number; sub: number | null; desde: number | null }

// Direccion de una pagina de la guia
function slugDe(g: Guia, p: number, v: number) {
  return g.rutas.find((r) => r.p === p && r.v === v)?.s ?? g.rutas.find((r) => r.p === p)?.s ?? ''
}

export default function App() {
  const { t, i18n } = useTranslation()
  const language = (esIdiomaValido(i18n.resolvedLanguage ?? '') ? i18n.resolvedLanguage : 'en') as SupportedLanguage
  const video = useRef<HTMLVideoElement>(null)
  const [animacionLista, setAnimacionLista] = useState(false)
  const [intro, setIntro] = useState<'dentro' | 'saliendo' | 'fuera'>(() =>
    tocaPresentacion() ? 'dentro' : 'fuera'
  )
  const [posicionPanel, setPosicionPanel] = useState<number | null>(null)
  const [panelVisible, setPanelVisible] = useState(false)
  const [vista, setVista] = useState<Vista>(() =>
    RUTA_INICIAL
      ? { modo: 'video', indice: RUTA_INICIAL.indice, sub: RUTA_INICIAL.indice === APPS ? (RUTA_INICIAL.sub ?? 0) : null, desde: null }
      : { modo: 'guia', p: 1, v: 0 }
  )
  // Direccion de la guia por resolver cuando lleguen sus datos (al entrar o al ir atras/adelante)
  const [slugPendiente, setSlugPendiente] = useState<string | null>(RUTA_INICIAL ? null : (RUTA_GUIA_INICIAL?.slug ?? ''))
  const [guias, setGuias] = useState<Partial<Record<SupportedLanguage, Guia>>>({})
  const guia = guias[language]
  const idiomaAnterior = useRef<SupportedLanguage>(language)
  const [pantallaCompleta, setPantallaCompleta] = useState(false)
  const [cajaUtil, setCajaUtil] = useState<{ izq: number; ancho: number } | null>(null)
  const menu = useRef<HTMLElement>(null)
  const [borde, setBorde] = useState({ izq: 0, der: 0, ancho: 0, ordenador: false })
  const [esEscritorio, setEsEscritorio] = useState(false)
  const [esTableta, setEsTableta] = useState(false)
  const [esTumbada, setEsTumbada] = useState(false)
  const ocultador = useRef<number | null>(null)
  const zonaVideo = useRef<HTMLDivElement>(null)
  const zonaGuia = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const arrastre = useRef<{ desdeY: number; desdePos: number } | null>(null)
  const logoIntro = useRef<HTMLImageElement>(null)
  const logoCabecera = useRef<HTMLImageElement>(null)
  const sloganIntro = useRef<HTMLParagraphElement>(null)
  const sloganCabecera = useRef<HTMLSpanElement>(null)
  const [viaje, setViaje] = useState<string | undefined>(undefined)
  const [viajeSlogan, setViajeSlogan] = useState<string | undefined>(undefined)
  const [enPausa, setEnPausa] = useState(true)
  const [velocidad, setVelocidad] = useState(0)
  const [tiempo, setTiempo] = useState(0)
  const [duracion, setDuracion] = useState(0)

  const enVideo = vista.modo === 'video'
  // La proporcion de lo que se ve: la de las paginas de la guia (789 x 2295) o la de los videos (720 x 1606)
  const prop = enVideo ? 720 / 1606 : 789 / 2295
  const videoActivo = vista.modo === 'video' ? vista.indice : 0
  const appActiva = vista.modo === 'video' ? vista.sub : null

  // Datos de la guia del idioma activo (una vez por idioma)
  useEffect(() => {
    if (guias[language]) return
    let vivo = true
    // 29-12-2026 TAREA 0018: con su version, para que el navegador no use los de una publicacion anterior con el programa nuevo
    fetch(`/guia-web/guia-${language}.json?v=${VERSION_GUIA[language]}`)
      .then((r) => r.json() as Promise<Guia>)
      .then((g) => {
        if (vivo) setGuias((a) => ({ ...a, [language]: g }))
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [language, guias])

  // Al llegar los datos: la direccion pendiente pasa a su pagina (si no existe, la portada)
  useEffect(() => {
    if (!guia || slugPendiente === null) return
    const r = guia.rutas.find((x) => x.s === slugPendiente) ?? guia.rutas[0]
    // 29-12-2026: con atras y adelante, el mismo menu que se veia (el de la seccion o el de sus subapartados)
    const estado = window.history.state as { v?: number } | null
    setVista({ modo: 'guia', p: r.p, v: r.v || (estado?.v ?? 0) })
    setSlugPendiente(null)
  }, [guia, slugPendiente])

  // Al cambiar de idioma, la misma pagina en el otro idioma
  useEffect(() => {
    const antes = idiomaAnterior.current
    if (antes === language || !guia) return
    const g0 = guias[antes]
    idiomaAnterior.current = language
    if (vista.modo !== 'guia' || !g0) return
    const r = equivalente(slugDe(g0, vista.p, vista.v), g0, guia)
    setVista({ modo: 'guia', p: r.p, v: r.v || vista.v })
  }, [language, guia, guias, vista])

  // Pagina de la guia que se ve (o desde la que se abrio el video) y la que manda en el menu
  const paginaDe = (p: number | null) => (p === null ? undefined : guia?.paginas.find((x) => x.p === p))
  const paginaVista = vista.modo === 'guia' ? paginaDe(vista.p) : undefined
  const paginaMenu =
    vista.modo === 'guia'
      ? paginaVista
      : paginaDe(vista.desde ?? (guia ? guia.especiales[vista.sub === null ? '087_videos' : '087_videos_apps'] : null))

  // Queda marcada como vista al arrancar, para que recargar a media presentacion
  // no la repita
  useEffect(() => {
    try {
      window.sessionStorage.setItem(CLAVE_INTRO, '1')
    } catch {
      // Sin almacen no se puede recordar; no es motivo para romper nada
    }
  }, [])

  // La presentacion se mantiene 8 s y despues el logo viaja a la cabecera. El
  // eslogan entra a los 4,6 s, asi que queda 3,4 s en pantalla para leerlo.
  // Cada fase lleva su propio temporizador: si el visitante se la salta, lo que
  // quedaba pendiente se cancela y no puede devolverla a escena
  useEffect(() => {
    if (intro !== 'dentro') return
    const aSalir = setTimeout(() => setIntro('saliendo'), 8000)
    return () => clearTimeout(aSalir)
  }, [intro])

  useEffect(() => {
    if (intro !== 'saliendo') return
    const aFuera = setTimeout(() => setIntro('fuera'), 1100)
    return () => clearTimeout(aFuera)
  }, [intro])

  // Cualquier gesto la corta en seco: clic, tecla, rueda o toque
  useEffect(() => {
    if (intro === 'fuera') return
    const saltar = () => setIntro('fuera')
    const gestos = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    gestos.forEach((g) => window.addEventListener(g, saltar, { passive: true }))
    return () => gestos.forEach((g) => window.removeEventListener(g, saltar))
  }, [intro])

  // El destino se mide en pantalla, asi encaja con la cabecera en cualquier tamano
  useEffect(() => {
    if (intro !== 'saliendo') return
    const recorrido = (a?: DOMRect, b?: DOMRect) =>
      a && b ? `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})` : undefined

    setViaje(recorrido(logoIntro.current?.getBoundingClientRect(), logoCabecera.current?.getBoundingClientRect()))
    setViajeSlogan(
      recorrido(sloganIntro.current?.getBoundingClientRect(), sloganCabecera.current?.getBoundingClientRect())
    )
  }, [intro])

  // Se reinicia el reproductor cada vez que cambia el archivo, sea por cambio de
  // punto o de idioma. Los puntos en obras comparten archivo, asi que sin load()
  // el <video> conservaria el fotograma ya decodificado y no se veria la portada
  // nueva. Y al cambiar de idioma el navegador recarga parado, asi que los
  // botones tienen que volver a pausa en vez de seguir mostrando la marcha
  useEffect(() => {
    video.current?.load()
    setEnPausa(true)
    setTiempo(0)
    setDuracion(0)
    setAnimacionLista(false)
  }, [videoActivo, appActiva, language, enVideo])

  // Navegadores con ahorro de datos ignoran el preload y no disparan onLoadedData.
  // Se atiende a varios eventos y, si ninguno llega, se muestra igualmente
  useEffect(() => {
    const v = video.current
    if (!v) return
    const listo = () => setAnimacionLista(true)
    const eventos = ['loadedmetadata', 'loadeddata', 'canplay', 'error'] as const
    eventos.forEach((e) => v.addEventListener(e, listo))
    if (v.readyState >= 1) listo()
    const respaldo = window.setTimeout(listo, 4000)
    return () => {
      eventos.forEach((e) => v.removeEventListener(e, listo))
      window.clearTimeout(respaldo)
    }
  }, [videoActivo, appActiva, enVideo])

  // Mantiene sincronizados el reloj y la barra con la reproduccion
  useEffect(() => {
    const v = video.current
    if (!v) return
    // defaultPlaybackRate es el que el navegador aplica al cargar la fuente
    v.defaultPlaybackRate = VELOCIDADES[0]
    v.playbackRate = VELOCIDADES[0]
    const alAvanzar = () => setTiempo(v.currentTime)
    const alTenerDatos = () => setDuracion(Number.isFinite(v.duration) ? v.duration : 0)
    v.addEventListener('timeupdate', alAvanzar)
    v.addEventListener('loadedmetadata', alTenerDatos)
    alTenerDatos()
    return () => {
      v.removeEventListener('timeupdate', alAvanzar)
      v.removeEventListener('loadedmetadata', alTenerDatos)
    }
  }, [enVideo])

  // El navegador reinicia playbackRate al cargar el video, hay que reaplicarlo
  useEffect(() => {
    if (video.current) video.current.playbackRate = VELOCIDADES[velocidad]
  }, [velocidad, animacionLista])

  // Un solo boton recorre las velocidades y vuelve al principio
  const siguienteVelocidad = () => {
    setVelocidad((i) => (i + 1) % VELOCIDADES.length)
  }

  // El panel se retira solo si nadie lo toca
  const posponerOcultado = () => {
    if (ocultador.current) window.clearTimeout(ocultador.current)
    ocultador.current = window.setTimeout(() => setPanelVisible(false), 4000)
  }

  const alternarPanel = () => {
    setPanelVisible((visible) => {
      if (!visible) posponerOcultado()
      return !visible
    })
  }

  // Al terminar la presentacion el panel se muestra y arranca su cuenta atras
  useEffect(() => {
    if (intro !== 'fuera') return
    setPanelVisible(true)
    posponerOcultado()
    return () => {
      if (ocultador.current) window.clearTimeout(ocultador.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro])

  // El panel se arrastra solo en vertical y sin salirse del area del video
  const empezarArrastre = (e: ReactPointerEvent<HTMLDivElement>) => {
    posponerOcultado()
    if ((e.target as HTMLElement).closest('button, input')) return
    const zona = zonaVideo.current
    const p = panel.current
    if (!zona || !p) return
    arrastre.current = {
      desdeY: e.clientY,
      desdePos: p.getBoundingClientRect().top - zona.getBoundingClientRect().top
    }
    p.setPointerCapture(e.pointerId)
  }

  const moverArrastre = (e: ReactPointerEvent<HTMLDivElement>) => {
    const a = arrastre.current
    const zona = zonaVideo.current
    const p = panel.current
    if (!a || !zona || !p) return
    const tope = zona.clientHeight - p.offsetHeight
    setPosicionPanel(Math.min(tope, Math.max(0, a.desdePos + (e.clientY - a.desdeY))))
  }

  const soltarArrastre = (e: ReactPointerEvent<HTMLDivElement>) => {
    posponerOcultado()
    arrastre.current = null
    panel.current?.releasePointerCapture(e.pointerId)
  }

  // Si el navegador no admite pantalla completa sobre el contenedor (Safari en iPhone),
  // se expande por CSS y el resultado visual es el mismo. En movil se expande siempre
  // por CSS: la pantalla completa real hace que el navegador ponga encima un aviso
  // que la pagina no puede quitar y que tapa la parte de abajo del video
  const alternarPantallaCompleta = () => {
    const zona = zonaVideo.current
    if (!zona) return
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      return
    }
    if (!esEscritorio) {
      setPantallaCompleta((v) => !v)
      return
    }
    if (typeof zona.requestFullscreen === 'function') {
      zona.requestFullscreen().catch(() => setPantallaCompleta((v) => !v))
      return
    }
    setPantallaCompleta((v) => !v)
  }

  // En escritorio todo se agrupa en un escenario del ancho de menu mas video
  useEffect(() => {
    const consulta = window.matchMedia('(min-width: 640px) and (min-aspect-ratio: 6/5)')
    const vertical = window.matchMedia('(min-width: 640px) and (max-aspect-ratio: 1199/1000)')
    const tumbada = window.matchMedia('(min-width: 640px) and (max-width: 1199px) and (min-height: 600px) and (min-aspect-ratio: 6/5)')
    const mirar = () => {
      setEsEscritorio(consulta.matches)
      setEsTableta(vertical.matches)
      setEsTumbada(tumbada.matches)
    }
    mirar()
    consulta.addEventListener('change', mirar)
    vertical.addEventListener('change', mirar)
    tumbada.addEventListener('change', mirar)
    return () => {
      consulta.removeEventListener('change', mirar)
      vertical.removeEventListener('change', mirar)
      tumbada.removeEventListener('change', mirar)
    }
  }, [])

  // Los bordes del grupo salen del video, que no se mueve de su sitio
  useEffect(() => {
    const n = menu.current
    const z = zonaVideo.current
    if (!n || !z) return
    const medir = () => {
      const r = z.getBoundingClientRect()
      setBorde({
        izq: Math.round(r.left - n.offsetWidth),
        der: Math.round(r.right),
        ancho: n.offsetWidth,
        // Desde 1200px de ancho no es una tableta: el pie va mas grande
        ordenador: window.innerWidth >= 1200
      })
    }
    const observador = new ResizeObserver(medir)
    observador.observe(z)
    observador.observe(n)
    medir()
    window.addEventListener('resize', medir)
    return () => {
      observador.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [])

  // Al cambiar el tamano de la zona: recolocar el panel dentro y ajustarlo al video visible
  useEffect(() => {
    const z = zonaVideo.current
    if (!z) return
    const reajustar = () => {
      const ancho = z.clientWidth
      const alto = z.clientHeight
      const util = Math.min(ancho, (alto * 720) / 1606)
      setCajaUtil({ izq: Math.round((ancho - util) / 2), ancho: Math.round(util) })
      const alturaPanel = panel.current?.offsetHeight ?? 0
      setPosicionPanel((pos) => (pos === null ? null : Math.min(Math.max(0, alto - alturaPanel), pos)))
    }
    const observador = new ResizeObserver(reajustar)
    observador.observe(z)
    reajustar()
    return () => observador.disconnect()
  }, [animacionLista])

  useEffect(() => {
    const alCambiar = () => setPantallaCompleta(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', alCambiar)
    return () => document.removeEventListener('fullscreenchange', alCambiar)
  }, [])

  // Cada pagina de la guia empieza arriba del todo
  useEffect(() => {
    zonaGuia.current?.scrollTo({ top: 0 })
  }, [vista])

  const prepararVideo = () => {
    setEnPausa(true)
    setTiempo(0)
    setDuracion(0)
    setAnimacionLista(false)
    setPanelVisible(true)
    posponerOcultado()
  }

  // Ir a una pagina de la guia: anade una entrada al historial, el boton atras funciona
  const irAPagina = (p: number, v = 0) => {
    if (pantallaCompleta) setPantallaCompleta(false)
    setVista({ modo: 'guia', p, v })
    if (guia) window.history.pushState({ v }, '', rutaGuia(language, slugDe(guia, p, v)))
  }

  // Abrir un video-tutorial; su menu es el de la pagina desde la que se abre
  const abrirVideo = (indice: number, sub: number | null) => {
    const desde = vista.modo === 'guia' ? vista.p : vista.desde
    prepararVideo()
    setVista({ modo: 'video', indice, sub, desde })
    window.history.pushState(null, '', rutaDe(language, indice, sub))
  }

  // Enlaces de las paginas de la guia: otra pagina, un video-tutorial de esta web o una web de fuera
  const ir = (d: DestinoGuia) => {
    if (d.p) {
      irAPagina(d.p, d.v ?? 0)
      return
    }
    if (!d.url) return
    const u = new URL(d.url)
    if (u.hostname === 'ap3c.app') {
      const r = leerRuta(u.pathname)
      if (r) {
        abrirVideo(r.indice, r.indice === APPS ? (r.sub ?? 0) : r.sub)
        return
      }
      const g = leerRutaGuia(u.pathname)
      if (g && guia) {
        const x = guia.rutas.find((y) => y.s === g.slug) ?? guia.rutas[0]
        irAPagina(x.p, x.v)
        return
      }
    }
    window.open(d.url, '_blank', 'noopener,noreferrer')
  }

  // 24-12-2026 TAREA 0008 (webs): lo que lleva a otra pagina es un enlace de verdad, con su direccion
  const caminoDe = (p: number, v = 0) => rutaGuia(language, guia ? slugDe(guia, p, v) : '')
  const enlacePagina = (p: number, v = 0) => enlaceA(caminoDe(p, v), () => irAPagina(p, v))

  // Los mismos destinos que ir(): las webs de fuera se abren aparte
  const enlaceDestino = (d: DestinoGuia) => {
    if (d.p) return enlacePagina(d.p, d.v ?? 0)
    const url = d.url ?? ''
    if (url.startsWith('https://ap3c.app/')) {
      const camino = new URL(url).pathname
      const r = leerRuta(camino)
      return enlaceA(r ? rutaDe(language, r.indice, r.indice === APPS ? (r.sub ?? 0) : r.sub) : rutaGuia(language, leerRutaGuia(camino)?.slug ?? ''), () => ir(d))
    }
    return { href: url, target: '_blank', rel: 'noopener noreferrer' }
  }

  // Direccion de lo que se ve, en cada idioma: a donde llevan ES y EN
  const caminoEn = (idioma: SupportedLanguage) => {
    if (vista.modo === 'video') return rutaDe(idioma, vista.indice, vista.sub)
    const slug = slugPendiente ?? (guia ? slugDe(guia, vista.p, vista.v) : '')
    if (idioma === language) return rutaGuia(idioma, slug)
    return rutaGuia(idioma, equivalente(slug, { rutas: RUTAS_GUIA[language] }, { rutas: RUTAS_GUIA[idioma] }).s)
  }

  // Atras y adelante del navegador
  useEffect(() => {
    const alNavegar = () => {
      const ruta = leerRuta(window.location.pathname)
      if (ruta) {
        prepararVideo()
        setVista((a) => ({
          modo: 'video',
          indice: ruta.indice,
          sub: ruta.indice === APPS ? (ruta.sub ?? 0) : ruta.sub,
          desde: a.modo === 'guia' ? a.p : a.desde
        }))
        if (ruta.idioma !== language) void i18n.changeLanguage(ruta.idioma)
        return
      }
      const g = leerRutaGuia(window.location.pathname)
      if (!g) return
      if (g.idioma !== language) {
        idiomaAnterior.current = g.idioma
        void i18n.changeLanguage(g.idioma)
      }
      setSlugPendiente(g.slug)
    }
    window.addEventListener('popstate', alNavegar)
    return () => window.removeEventListener('popstate', alNavegar)
  })

  const irA = (segundos: number) => {
    const v = video.current
    if (!v) return
    v.currentTime = segundos
    setTiempo(segundos)
  }

  const alternarPausa = () => {
    const v = video.current
    if (!v) return
    if (v.paused) {
      void v.play()
      setEnPausa(false)
    } else {
      v.pause()
      setEnPausa(true)
    }
  }

  const detener = () => {
    const v = video.current
    if (!v) return
    v.pause()
    v.currentTime = 0
    setEnPausa(true)
  }

  // ---- MENU LATERAL: el mismo que la franja de la guia en la pagina que se ve. Nivel 1 (portada e indice
  // general): los catorce capitulos y, al final, el menu extra GUIA APP PLACE. Niveles de dentro: << VOLVER, el
  // titulo del nivel si lo lleva y sus opciones (la de la pagina, marcada); bajo la marcada, si ocupa varias
  // paginas, sus paginas numeradas
  type Enlace = ReturnType<typeof enlaceDestino>
  type Boton = { t: string; activo: boolean; enlace: Enlace; paginas?: { n: number; activo: boolean; enlace: Enlace }[] }
  const botones: Boton[] = []
  let nivel1 = false
  if (guia && paginaMenu) {
    // 29-12-2026 TAREA 0018: al entrar en una seccion, sus apartados; al pulsar el primero, sus subapartados
    const m = (vista.modo === 'guia' && vista.v === 100 && paginaMenu.menuSeccion) || paginaMenu.menu
    if (m === null) {
      nivel1 = true
      // 19-11 23:11 el administrador: arriba del todo, PORTADA, sin numero (la numeracion sigue siendo la de la guia)
      botones.push({
        t: t('guia.portada'),
        activo: vista.modo === 'guia' && paginaMenu.p === guia.especiales['01_portada'],
        enlace: enlacePagina(guia.especiales['01_portada'])
      })
      guia.corto.forEach((c, i) =>
        // 04-12 TAREA 0033: la SECCION 1 (CÓMO USAR ESTA GUÍA) no va en la web: su nombre llega vacio y no se pinta
        c === '' ? undefined : botones.push({
          t: i === 0 ? c : `${i} ${c}`, // 04-12 TAREA 0033: como la guia: ÍNDICE sin numero y las secciones con su numero (la 1 no va en la web)
          // 23-11 el administrador: al llegar con VOLVER, en amarillo el boton del que vienes (variante 200 + capitulo)
          activo: vista.modo === 'guia' && (vista.v >= 200 ? vista.v - 200 === i : paginaMenu.cap === i),
          enlace: enlacePagina(guia.inicio[i], paginaDe(guia.inicio[i])?.menuSeccion ? 100 : 0)
        })
      )
    } else {
      botones.push({ t: `<< ${t('apps.volver')}`, activo: false, enlace: enlacePagina(m.volver.p ?? 0, m.volver.v ?? 0) })
      if (!m.sinTitulo) botones.push({ t: m.titulo, activo: false, enlace: enlacePagina(m.tituloPag) })
      const pv = vista.modo === 'guia' ? vista : null
      m.items.forEach((it, idx) => {
        // En un video, la opcion marcada es la de la pagina desde la que se abrio; al llegar con VOLVER (23-11), el
        // boton del que vienes (variante 100 + boton)
        // 04-12 TAREA 0033: en un video, la opcion del menu que abre ese video (8.3.x), como en la guia
        const rv = it.to.url ? leerRuta(new URL(it.to.url).pathname) : null
        const activo =
          pv === null
            ? vista.modo === 'video' && rv
              ? rv.indice === vista.indice && (rv.indice === APPS ? (rv.sub ?? 0) === vista.sub : true)
              : it.yo && !(vista.modo === 'video' && m.items.some((o) => o.to.url))
            : pv.v >= 100 && pv.v < 200
              ? idx === pv.v - 100
              : pv.v > 0 && pv.v < 200 // 23-11: v >= 300 (fila del indice en amarillo): el menu, como la pagina
                ? it.to.p === pv.p && (it.to.v ?? 0) === pv.v
                : it.yo || (it.to.p === pv.p && !(it.to.v ?? 0))
        botones.push({
          t: it.t,
          activo,
          enlace: enlaceDestino(it.to), // 04-12 TAREA 0033: o el video (url)
          paginas:
            activo && it.pags.length > 1
              ? it.pags.map((p, k) => ({ n: k + 1, activo: pv?.p === p, enlace: enlacePagina(p) }))
              : undefined
        })
      })
    }
  }
  // Como en la guia: si no caben con su nombre, solo con su numero (los nombres estan en el indice del capitulo)
  const soloNumero = !nivel1 && Boolean(paginaMenu?.soloNum)
  // 23-11: como la guia (solo numeros): «RAZÓN 01» / «REASON 01» enteros y, si el apartado tiene varias paginas, su «(k)»
  const numCorto = (t: string) => {
    const raz = /^(RAZÓN|REASON) \d+/.exec(t)
    const k = /\(\d+\)$/.exec(t)
    return (raz ? raz[0] : t.split(' ')[0]) + (k && !raz ? ' ' + k[0] : '')
  }
  // Las palabras largas del menu llevan sus puntos de corte: si no caben, se parten con guion por su silaba
  // en los dos idiomas, porque no todos los navegadores traen el diccionario para partirlas ellos. En espanol
  // cada palabra larga va en su propia caja: pasa entera a la linea siguiente y solo se parte si no cabe en una
  const conGuiones = (texto: string): ReactNode => {
    if (language === 'en')
      return texto.replace(/[A-Za-z]{6,}/g, (w) => CORTES_EN[w] ?? guia?.guiones?.[w] ?? w)
    // En PC el menu mide lo que su linea mas larga y no hace falta partir nada
    if (esEscritorio) return texto
    return (texto.match(/\s+|[^\s-]+-?|-/g) ?? []).map((trozo, i) =>
      /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{6,}/.test(trozo) ? (
        <span key={i} className="inline-block max-w-full">
          {trozo.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{6,}/g, silabas)}
        </span>
      ) : (
        trozo
      )
    )
  }
  const creciendo = botones.length >= 9

  // 19-11 21:53 el administrador: el menu nunca se desplaza. Si sus botones no caben, la letra baja de 4 en 4 %
  // hasta que caben todos. 24-12-2026 TAREA 0008 (webs), el administrador: los botones, del ancho necesario: en PC
  // el menu mide lo que su linea mas larga, tambien con la letra reducida o con nombres partidos en dos lineas
  const firmaMenu = `${language}|${botones.map((b) => b.t + (b.paginas?.length ?? '')).join('#')}`
  const [ajusteMenu, setAjusteMenu] = useState<{ firma: string; esc: number; rel: number; ancho: number | null }>({ firma: '', esc: 1, rel: 1, ancho: null })
  const [tamVentana, setTamVentana] = useState(0)
  useEffect(() => {
    const cambio = () => setTamVentana((n) => n + 1)
    window.addEventListener('resize', cambio)
    void document.fonts.ready.then(cambio) // con la letra de verdad ya cargada, se vuelve a medir
    return () => window.removeEventListener('resize', cambio)
  }, [])
  useLayoutEffect(() => {
    const n = menu.current
    if (!n) return
    const clave = `${firmaMenu}|${prop}|${tamVentana}|${esEscritorio}|${esTableta}|${esTumbada}`
    if (ajusteMenu.firma !== clave) {
      // menu nuevo o ventana nueva: se vuelve a medir con la letra normal
      // En tableta en horizontal, el menu de la portada empieza con la letra con la que su nombre mas largo cabe en una
      // linea: cada letra ocupa 0,74 de los 16,8px, y 27px son los margenes y el borde
      const largo = Math.max(t('guia.pdf').length, ...botones.map((b) => b.t.length))
      const esc = esTumbada && nivel1 ? Math.min(1, Math.floor(((ANCHO_TUMBADA - 27) / (largo * 0.74 * 16.8)) * 100) / 100) : esEscritorio || esTableta ? 1 : escalaMovil(prop)
      setAjusteMenu({ firma: clave, esc, rel: 1, ancho: null })
      return
    }
    // 24-12-2026 TAREA 0011 (webs): en PC, cuando la letra ya ha bajado al 70 %, lo que cede es el aire de los
    // botones; solo si ni asi caben sigue bajando la letra. Antes el aire no cedia y en ventanas bajas se cortaban
    if (n.scrollHeight > n.clientHeight + 1) {
      const { esc, rel } = ajusteMenu
      if (esEscritorio && esc <= 0.7 && rel > 0) {
        setAjusteMenu({ firma: clave, esc, rel: Math.max(0, Math.round((rel - 0.1) * 100) / 100), ancho: null })
        return
      }
      if (esc > (esEscritorio ? 0.2 : 0.4)) {
        setAjusteMenu({ firma: clave, esc: Math.round((esc - 0.04) * 100) / 100, rel, ancho: null })
        return
      }
    }
    if (!esEscritorio || esTumbada || ajusteMenu.ancho !== null) return
    // la linea mas larga de todos los botones, mas el margen que llevan a la derecha
    const boton = n.querySelector('a')
    if (!boton) return
    const caja = boton.getBoundingClientRect().left + parseFloat(getComputedStyle(boton).borderLeftWidth) + parseFloat(getComputedStyle(boton).paddingLeft)
    const textos = document.createTreeWalker(n, NodeFilter.SHOW_TEXT)
    const linea = document.createRange()
    let fin = 0
    while (textos.nextNode()) {
      linea.selectNodeContents(textos.currentNode)
      // los botones sueltos del final (PDF, Telegram): por su ancho, que el de Telegram va centrado
      const suelto = textos.currentNode.parentElement?.closest('a')?.parentElement === n
      for (const r of linea.getClientRects()) fin = Math.max(fin, suelto ? caja + r.width : r.right)
    }
    if (fin === 0) return
    const margen = parseFloat(getComputedStyle(boton).paddingRight) + parseFloat(getComputedStyle(n).paddingRight)
    setAjusteMenu({ ...ajusteMenu, ancho: Math.ceil(fin - n.getBoundingClientRect().left + margen) })
  })

  // 09-12-2026 TAREA 0041: enlace del pie a la politica de privacidad (/es/privacidad, /en/privacy: la guia 11.5)
  const caminoPrivacidad = rutaGuia(language, t('footer.privacySlug'))
  const slugPrivacidad = leerRutaGuia(caminoPrivacidad)?.slug
  const rutaPrivacidad = guia?.rutas.find((y) => y.s === slugPrivacidad)
  const enlacePrivacidad = (clase: string) => (
    <a
      {...(rutaPrivacidad
        ? enlaceA(caminoPrivacidad, () => irAPagina(rutaPrivacidad.p, rutaPrivacidad.v))
        : { href: caminoPrivacidad })}
      className={['whitespace-nowrap text-crema underline underline-offset-2 transition-colors hover:text-crema', clase].join(' ')}
    >
      {t('footer.privacy')}
    </a>
  )

  // Nombre de lo que se ve: la opcion marcada del menu, el titulo del nivel o el de la web
  const nombreVista = (() => {
    if (vista.modo === 'video') return appActiva === null ? t(`videos.v${videoActivo}`) : t(`apps.${SLUGS_APPS.en[appActiva]}`)
    const marcado = botones.find((b) => b.activo && !b.t.startsWith('<<'))
    if (marcado && !nivel1) return marcado.t
    if (paginaVista?.menu && !paginaVista.menu.sinTitulo) return paginaVista.menu.titulo
    if (paginaVista?.nombre) return paginaVista.nombre
    if (marcado) return paginaVista?.nombre ?? marcado.t.replace(/^\d+\s+/, '')
    return t('hero.title')
  })()

  // Nombre completo (con su numero de pagina si el apartado ocupa varias) y descripcion, para los buscadores
  const textos = i18n.getResourceBundle(language, 'translation') as Textos
  const nombreCompleto =
    vista.modo === 'video' ? nombreVideo(nombreVista, textos) : guia && paginaVista ? nombreGuia(guia, paginaVista, textos) : t('hero.title')
  const descripcion =
    vista.modo === 'video'
      ? textos.descripciones[appActiva === null ? SLUGS.en[videoActivo] : SLUGS_APPS.en[appActiva]]
      : paginaVista
        ? descripcionGuia(paginaVista, textos)
        : t('meta.description')

  // El idioma y lo que se ve deben reflejarse en el documento y en la direccion
  useEffect(() => {
    let camino: string | null = null
    if (vista.modo === 'video') camino = rutaDe(language, vista.indice, vista.sub)
    else if (guia && slugPendiente === null) camino = rutaGuia(language, slugDe(guia, vista.p, vista.v))
    if (camino === null) return
    if (window.location.pathname !== camino) {
      window.history.replaceState(null, '', camino)
    }

    // Los mismos que lleva el HTML de la pagina (vite.config.ts)
    const title = tituloDe(nombreCompleto, textos)
    const description = descripcion
    const url = `https://ap3c.app${camino}`

    document.documentElement.lang = language
    document.title = title
    setMeta('meta[name="description"]', description)
    setMeta('meta[property="og:title"]', title)
    setMeta('meta[property="og:description"]', description)
    setMeta('meta[property="og:url"]', url)
    setMeta('meta[property="og:locale"]', OG_LOCALES[language] ?? 'en_US')

    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) canonical.href = url
  }, [language, vista, guia, slugPendiente, nombreCompleto, descripcion, textos])

  // En el ordenador, el logo (128px) y el eslogan van centrados sobre los botones, que empiezan 12px dentro del menu y
  // llegan hasta la pagina, pegados a ella. Con un menu muy estrecho no pasan de su borde derecho, que es donde empieza la pagina
  const centroMenu = Math.min(borde.izq + SANGRIA_CABECERA + (borde.ancho - SANGRIA_CABECERA) / 2, borde.izq + borde.ancho - 98)

  return (
    // En el movil (28-12-2026 TAREA 0018, el administrador): --col es el ancho de los botones, todo lo que la pagina de la guia deja
    // libre entre las dos franjas de 58px (la misma cuenta esta en anchoColumna); --logotipo, el del logo, que cabe en la franja de
    // arriba para que los botones empiecen a la altura de la pagina; --letras, la medida con la que se calcula la letra del eslogan
    <div
      style={{ '--prop': prop } as CSSProperties}
      className="web-raiz relative min-h-dvh overflow-hidden [--col:max(70px,calc(100vw_-_(100dvh_-_116px)*var(--prop)))] [--logotipo:58px] [--letras:clamp(70px,calc(100vw_-_(100dvh_-_116px)/2.13),100px)]">

      {/* Titulo principal de la pagina, para los buscadores y los lectores de pantalla: no se ve */}
      <h1 className="sr-only">{nombreCompleto}</h1>
      {enVideo && <p className="sr-only">{descripcion}</p>}

      <div aria-hidden="true" className="field pointer-events-none absolute inset-0" />


      <nav
        ref={menu}
        aria-label={t('guia.menu')}
        style={
          {
            ...((esEscritorio || esTableta) && !pantallaCompleta ? { left: borde.izq } : {}),
            ...(esTumbada && !nivel1 ? { '--sep': '0.02em' } : {}),
            ...(esEscritorio && !esTumbada && ajusteMenu.ancho !== null ? { width: ajusteMenu.ancho } : {}),
            '--esc': ajusteMenu.esc,
            '--rel': ajusteMenu.rel,
            // Con el movil tumbado y mas de ocho botones, el menu va en dos columnas (index.css)
            '--filas': Math.ceil((botones.length + (nivel1 ? 1 : 0)) / 2)
          } as CSSProperties
        }
        className={[
          'web-menu absolute bottom-[58px] left-[-1px] top-[58px] z-10 flex w-[calc(var(--col)+1px)] flex-col overflow-hidden tableta:top-[224px] tableta:w-[220px] pc:bottom-[75px] pc:top-[178px] pc:w-fit pc:max-w-[300px] pc:pl-3 pc:pr-0 tumbada:top-[250px] tumbada:bottom-[8px] tumbada:w-[200px] tumbada:px-0',
          pantallaCompleta ? 'hidden' : ''
        ].join(' ')}
      >
        {botones.map((b, i) => (
          <div key={`${i}-${b.t}`} className={['flex flex-col', creciendo ? 'flex-1' : 'flex-none min-h-[calc(100%/12)]'].join(' ')}>
            <a
              {...b.enlace}
              aria-current={b.activo ? 'true' : undefined}
              className={[
                claseBoton(b.activo, true, i === botones.length - 1 && !nivel1 && !b.paginas),
                'select-none' /* 20-11 09:49: «<< VOLVER» a la izquierda, alineado con los numeros del menu (mismo margen) */
              ].join(' ')}
            >
              {b.t.startsWith('<<') ? (
                // 19-11 23:42 el administrador: «<< VOLVER» como en la guia: amarillo calido (255,222,80), trazo
                // grueso y «VOLVER» mas grande que «<<» y que los demas botones (letra 4 frente a 3)
                // En PC el boton guarda el ancho de «<< VOLVER» con la letra del menu y encima
                // va el de la guia, con las letras un poco mas juntas, como en la guia, para que quepa
                <span className="relative pc:inline-block">
                  <span aria-hidden="true" className="invisible hidden pc:inline">{b.t}</span>
                  <span className="font-bold text-[#ffde50] pc:absolute pc:inset-0 pc:flex pc:items-center pc:justify-start pc:gap-[0.35em] pc:whitespace-nowrap pc:tracking-[0.02em]">
                    <span>{'<<'}</span> <span className="text-[1.333em]">{b.t.slice(2).trim()}</span>
                  </span>
                </span>
              ) : (
                // 28-12-2026 TAREA 0018, el administrador: en el movil, los de la portada, en una sola linea
                <span
                  className={['min-w-0 hyphens-auto break-words', nivel1 ? 'web-una-linea' : ''].join(' ')}
                  style={nivel1 ? unaLinea(b.t) : undefined}
                >
                  {soloNumero ? numCorto(b.t) : conGuiones(b.t)}
                </span>
              )}
            </a>
            {b.paginas && (
              <span className="flex flex-wrap gap-1 border-l-[3px] border-l-transparent px-1.5 py-1 pc:px-3">
                {b.paginas.map((q) => (
                  <a
                    key={q.n}
                    {...q.enlace}
                    aria-current={q.activo ? 'true' : undefined}
                    className={[
                      'min-w-[1.6rem] cursor-pointer select-none rounded-sm border border-crema/60 px-1 py-0.5 text-center font-mono text-[length:calc(0.66rem*var(--esc,1))] tableta:min-w-[2.2rem] tableta:text-[length:calc(0.95rem*var(--esc,1))] pc:min-w-[2.2rem] pc:text-[length:calc(0.95rem*var(--esc,1))]',
                      q.activo ? 'bg-accent text-deep' : 'text-crema hover:bg-line/40'
                    ].join(' ')}
                  >
                    {q.n}
                  </a>
                ))}
              </span>
            )}
          </div>
        ))}
        {nivel1 && (
          <a
            href={PDF_GUIA[language]}
            target="_blank"
            rel="noopener noreferrer"
            className={[claseBoton(false, creciendo, true), 'text-accent'].join(' ')}
          >
            {/* 28-12-2026 TAREA 0018, el administrador: en una sola linea, con las letras un poco mas juntas y, si aun asi no cabe, algo mas pequeñas */}
            <span
              className="web-una-linea min-w-0 hyphens-auto break-words"
              style={unaLinea(t('guia.pdf'))}
            >
              {t('guia.pdf')}
            </span>
          </a>
        )}
        {/* 20-11 09:23 el administrador: en toda la seccion de CONTACTO (13), abajo del menu, CONTACTANOS VIA TELEGRAM
            (azul, como el de la portada; abre el mismo Telegram). 20-11 13:39: PEGADO al ultimo boton del menu (sin mt-auto) */}
        {!nivel1 && vista.modo === 'guia' && paginaMenu?.cap === (guia?.capContacto ?? 12) && (
          <a
            href="https://t.me/ap3cApp"
            target="_blank"
            rel="noopener noreferrer"
            className={[claseBoton(false, false, true), 'justify-center !text-center'].join(' ')}
          >
            {/* 06-12 14:03 TAREA 0036 el administrador: verde esmeralda como el resto de botones (en amarillo no se leia) */}
            {/* 20-11 14:56 el administrador: el mismo tipo de texto que «<< VOLVER» (amarillo calido, negrita, letra grande) */}
            <span className="min-w-0 hyphens-auto break-words font-bold text-[#ffde50] text-[1.333em] leading-tight tracking-[0.02em]">{conGuiones(t('guia.telegram'))}</span>
          </a>
        )}
      </nav>

      <div
        ref={zonaVideo}
        className={
          pantallaCompleta
            ? 'fixed inset-0 z-40 bg-fondo'
            : // en el movil, la pagina de la guia y los videos llegan de lado a lado. 24-12-2026 TAREA 0011 (webs): lo
              // que el video no llena va en el amarillo de sus bordes, no en el azul oscuro de la web
              [
                'absolute bottom-[58px] left-[var(--col)] right-0 top-[58px] tableta:left-[220px] tableta:mx-auto tableta:aspect-[var(--prop)] tableta:h-[min(calc(100dvh-116px),calc((100vw-224px)/var(--prop)))] pc:bottom-0 pc:left-[220px] pc:right-0 pc:top-0 pc:mx-auto pc:my-0 pc:aspect-[var(--prop)] pc:h-dvh',
                enVideo ? 'bg-amarillo' : ''
              ].join(' ')
        }
      >
        {!enVideo && (
          <div ref={zonaGuia} className="h-full w-full overflow-hidden">
            {paginaVista && slugPendiente === null ? (
              <GuiaPagina pagina={paginaVista as Pagina} idioma={guia?.lang ?? language} enlaceDe={enlaceDestino} titulo={nombreVista} />
            ) : (
              <div role="status" aria-live="polite" className="flex h-full items-center justify-center gap-[18px]">
                <span aria-hidden="true" className="size-[30px] animate-spin rounded-full border-[3px] border-line border-t-accent" />
                <span className="font-mono text-lg uppercase tracking-[0.16em] text-muted">{t('guia.cargando')}</span>
              </div>
            )}
          </div>
        )}

        {enVideo && (
        <video
          ref={video}
          src={videoDe(language, videoActivo, appActiva)}
          poster={portadaDe(language, videoActivo, appActiva)}
          muted
          playsInline
          preload="metadata"
          onLoadedData={() => setAnimacionLista(true)}
          onClick={alternarPanel}
          onDoubleClick={alternarPantallaCompleta}
          onEnded={() => {
            setEnPausa(true)
            if (video.current) video.current.currentTime = 0
            setTiempo(0)
          }}
          className="h-full w-full object-contain"
        />
        )}

        {/* 09-12-2026 TAREA 0041: arriba del todo, PARA ELIMINAR TU CUENTA, ESCRIBE A @AP3CAPP EN TELEGRAM (abre el Telegram) */}
        {/* 09-12 el administrador: en el movil, letra de 13 px (a 360 px de ancho, en ingles, con 15 px ocupaba 3 lineas) */}
        {enVideo && appActiva === null && videoActivo === ELIMINAR_CUENTA && (
          <a
            href="https://t.me/ap3cApp"
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-x-0 top-0 z-30 block border-y-[3px] border-[#0d3f6e] bg-[#fecd07] px-3 py-2 text-center font-mono text-[0.8125rem] font-bold uppercase leading-tight tracking-[0.04em] text-[#0d3f6e] pc:text-lg"
          >
            {t('eliminar.aviso')}
          </a>
        )}

        {enVideo && !animacionLista && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-[18px]"
          >
            <span
              aria-hidden="true"
              className="size-[30px] animate-spin rounded-full border-[3px] border-line border-t-accent"
            />
            <span className="font-mono text-lg uppercase tracking-[0.16em] text-muted">
              {t('hero.loading')}
            </span>
          </div>
        )}
        {enVideo && (
        <div
            ref={panel}
            onPointerDown={empezarArrastre}
            onPointerMove={moverArrastre}
            onPointerUp={soltarArrastre}
            onPointerCancel={soltarArrastre}
            title={t('controls.drag')}
            style={{
              ...(posicionPanel === null ? {} : { top: posicionPanel, bottom: 'auto' }),
              ...(pantallaCompleta && cajaUtil
                ? { left: cajaUtil.izq, right: 'auto', width: cajaUtil.ancho }
                : {})
            }}
            className={[
              'absolute inset-x-0 z-20 select-none border-y border-line/60 bg-surface/50 px-2 py-1.5 backdrop-blur-sm',
              'cursor-ns-resize touch-none transition-opacity duration-300',
              panelVisible ? 'opacity-100' : 'pointer-events-none opacity-0',
              posicionPanel === null ? 'bottom-36 pc:bottom-44' : ''
            ].join(' ')}
          >
            <div className="flex items-center justify-start gap-3">
              {(
                [
                  {
                    etiqueta: t('controls.stop'),
                    icono: <span className="block h-[0.85em] w-[0.85em] bg-current" />,
                    accion: detener
                  },
                  {
                    etiqueta: enPausa ? t('controls.play') : t('controls.pause'),
                    icono: enPausa ? (
                      <svg viewBox="0 0 10 12" fill="currentColor" className="block h-[0.85em] w-[0.72em]">
                        <path d="M0 0 10 6 0 12Z" />
                      </svg>
                    ) : (
                      <span className="flex items-center gap-[0.1em]">
                        <span className="h-[0.85em] w-[0.32em] bg-current" />
                        <span className="h-[0.85em] w-[0.32em] bg-current" />
                      </span>
                    ),
                    accion: alternarPausa
                  }
                ] as { etiqueta: string; icono: ReactNode; accion: () => void }[]
              ).map((b) => (
                <button
                  key={b.etiqueta}
                  type="button"
                  onClick={b.accion}
                  aria-label={b.etiqueta}
                  title={b.etiqueta}
                  className="cursor-pointer rounded-sm px-2 py-1 font-mono text-[2.45rem] leading-none text-crema transition-colors hover:bg-line/40 pc:text-[2.625rem]"
                >
                  {b.icono}
                </button>
              ))}
              <button
                type="button"
                onClick={siguienteVelocidad}
                aria-label={t('controls.faster')}
                title={t('controls.faster')}
                className="-ml-2 cursor-pointer rounded-sm px-2 py-1 font-mono text-[2.45rem] leading-none text-crema transition-colors hover:bg-line/40 pc:text-[2.625rem]"
              >
                {VELOCIDADES[velocidad]}x
              </button>

              <button
                type="button"
                onClick={alternarPantallaCompleta}
                aria-label={pantallaCompleta ? t('controls.exitFullscreen') : t('controls.fullscreen')}
                title={pantallaCompleta ? t('controls.exitFullscreen') : t('controls.fullscreen')}
                className="cursor-pointer rounded-sm px-2 py-1 font-mono text-[2.45rem] leading-none text-crema transition-colors hover:bg-line/40 pc:text-[2.625rem]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="block h-[0.85em] w-[0.85em]"
                >
                  {pantallaCompleta ? (
                    <>
                      <path d="M9 3v6H3" />
                      <path d="M15 3v6h6" />
                      <path d="M9 21v-6H3" />
                      <path d="M15 21v-6h6" />
                    </>
                  ) : (
                    <>
                      <path d="M3 9V3h6" />
                      <path d="M21 9V3h-6" />
                      <path d="M3 15v6h6" />
                      <path d="M21 15v6h-6" />
                    </>
                  )}
                </svg>
              </button>

              <svg
                aria-hidden="true"
                viewBox="0 0 16 46"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.1}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="ml-auto h-[46px] w-[18px] shrink-0 text-crema/60"
              >
                <path d="M8 3v40" />
                <path d="M2.5 8 8 3l5.5 5" />
                <path d="M2.5 38 8 43l5.5-5" />
              </svg>
            </div>

            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={duracion || 0}
                step={0.1}
                value={Math.min(tiempo, duracion || 0)}
                onChange={(e) => irA(Number(e.target.value))}
                aria-label={t('controls.timeline')}
                className="h-1 w-full cursor-pointer touch-auto accent-crema"
              />
              <span className="shrink-0 font-mono text-[1.3rem] leading-none tabular-nums text-muted pc:text-[1.4rem]">
                {reloj(tiempo)} / {reloj(duracion)}
              </span>
            </div>
        </div>
        )}
      </div>

      {/* 19-11 21:24 el administrador: el logo lleva a la portada del idioma que se ve (antes no habia como volver) */}
      <a
        {...(guia ? enlacePagina(guia.especiales['01_portada']) : { href: rutaGuia(language, '') })}
        aria-label={t('meta.title')}
      >
        <img
          ref={logoCabecera}
          style={
            esEscritorio && !pantallaCompleta
              ? { left: esTumbada ? borde.izq : centroMenu - 64 }
              : esTableta
                ? { left: borde.izq }
                : undefined
          }
          src="/logo-app-place.webp"
          alt="App Place Catalog"
          width={256}
          height={256}
          className={[
            'web-logo absolute left-0 top-0 z-10 w-[var(--logotipo)] cursor-pointer tableta:w-[220px] pc:w-32 tumbada:w-[200px]',
            intro === 'fuera' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          ].join(' ')}
        />
      </a>

      <p
        style={
          esEscritorio && !pantallaCompleta
            ? esTumbada
              ? { left: borde.izq }
              : { left: centroMenu, transform: 'translateX(-50%)', paddingLeft: '0.12em' }
            : esTableta
              ? {
                  left: borde.izq + borde.ancho,
                  right: `calc(100vw - ${borde.der - 99}px)`,
                  fontSize: `min(24px, ${(borde.der - borde.izq - borde.ancho - 107) / 11.2}px)`
                }
              : undefined
        }
        className={[
          // En movil, lo mas grande que cabe y centrado en el hueco entre el logo (70px),
          // las banderas (95px por la derecha) y la pagina (58px por abajo). El relleno compensa el espacio que deja la ultima letra
          'web-eslogan absolute left-[var(--logotipo)] right-[95px] top-[29px] z-10 -translate-y-1/2 whitespace-pre-line pl-[0.2em] text-center font-mono text-[clamp(0.825rem,calc((100vw-107px-var(--letras))/11.2),24px)] uppercase leading-[1.15] tracking-[0.2em] text-crema',
          'pc:left-0 pc:right-auto pc:top-[130px] pc:translate-y-0 pc:pl-0 pc:text-[19px] pc:leading-[1.2] pc:tracking-[0.12em] tumbada:top-[203px] tumbada:w-[200px] tumbada:text-[17.5px] tumbada:leading-[1.25] tumbada:tracking-[0.2em]',
          intro === 'fuera' ? 'opacity-100' : 'opacity-0'
        ].join(' ')}
      >
        <span ref={sloganCabecera} className="inline-block align-top">
          {t('hero.slogan')}
        </span>
      </p>

      {intro !== 'fuera' && (
        <>
          <div
            aria-hidden="true"
            className={[
              'fixed inset-0 z-40 bg-fondo transition-opacity duration-[900ms]',
              intro === 'saliendo' ? 'opacity-0' : 'opacity-100'
            ].join(' ')}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 px-6"
          >
            <img
              ref={logoIntro}
              src="/logo-app-place.webp"
              alt=""
              width={256}
              height={256}
              style={intro === 'saliendo' ? { transform: viaje } : undefined}
              className={[
                // Como en tajo.page: en movil, todo el ancho; en ordenador, 480px si la ventana es alta
                'w-full max-w-none [image-rendering:pixelated] pc:w-[min(480px,calc(100dvh-240px))]',
                intro === 'dentro'
                  ? 'intro-logo origin-center'
                  : 'origin-top-left transition-transform duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]'
              ].join(' ')}
            />
            <p
              ref={sloganIntro}
              style={intro === 'saliendo' ? { transform: viajeSlogan } : undefined}
              className={[
                'origin-top-left whitespace-pre-line text-center font-mono text-[min(2rem,calc((100vw-48px)/11.4))] uppercase leading-tight tracking-[0.2em] text-crema pc:text-5xl',
                intro === 'dentro'
                  ? 'intro-slogan'
                  : 'transition-transform duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]'
              ].join(' ')}
            >
              {t('hero.slogan')}
            </p>
            {/* 28-12-2026 TAREA 0018, el administrador: que se vea que es una app de Android. Igual en los dos idiomas; no viaja a la
                cabecera: se va con el fondo */}
            <p
              className={[
                'text-center font-mono text-[min(2rem,calc((100vw-48px)/11.4))] font-bold leading-tight tracking-[0.2em] text-accent pc:text-5xl',
                intro === 'dentro' ? 'intro-slogan' : 'opacity-0 transition-opacity duration-[900ms]'
              ].join(' ')}
            >
              ANDROID APP
            </p>
          </div>
        </>
      )}

      {/* A la derecha de la imagen; si no caben las dos banderas en fila, una debajo de otra */}
      <header
        style={
          esEscritorio && !pantallaCompleta
            ? { left: `min(${borde.der}px, calc(100vw - 70px))`, maxWidth: `max(70px, calc(100vw - ${borde.der}px))` }
            : esTableta
              ? { right: `calc(100vw - ${borde.der - 4}px)` }
              : undefined
        }
        className="web-idiomas absolute right-1 top-[5px] z-20 rounded-lg bg-fondo pc:right-auto pc:top-4"
      >
        <LanguageSwitcher caminoEn={caminoEn} />
      </header>

      <footer
        style={
          esEscritorio && !pantallaCompleta
            ? {
                left: borde.der + SEPARACION,
                // El sitio que queda hasta el borde: si no cabe en una linea, parte en dos
                maxWidth: `calc(100vw - ${borde.der + SEPARACION + 4}px)`,
                // En el ordenador, a 17px o lo justo para que «Todos los derechos» quepa en una linea
                ...(borde.ordenador
                  ? { fontSize: `min(1.0625rem, calc((100vw - ${borde.der + SEPARACION + 4}px) / 14.8))`, lineHeight: 1.25, letterSpacing: '0.02em' }
                  : { fontSize: `min(0.75rem, calc((100vw - ${borde.der + SEPARACION + 4}px) / 11.6))` })
              }
            : undefined
        }
        className="web-pie absolute bottom-1 left-0 right-0 z-20 flex flex-col items-center font-mono text-[14px] leading-[1.25] tracking-[0.03em] text-crema pc:bottom-2 pc:right-auto pc:items-start pc:gap-y-0.5 pc:text-left pc:text-xs pc:leading-4 pc:tracking-[0.1em]"
      >
        <span className="flex items-center gap-1.5 font-bold text-crema whitespace-nowrap pc:flex-wrap pc:gap-y-0">
          By
          <a
            href="https://iamjosepunto.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-accent decoration-2 underline-offset-3 transition-colors hover:text-accent"
          >
            IamJosePunto.dev
          </a>
        </span>
        <span className="flex items-center whitespace-nowrap pc:items-start pc:whitespace-normal">
          {`©${new Date().getFullYear()}`}
          <span className="ml-1.5">{t('footer.rights')}</span>
        </span>
        {/* 09-12-2026 TAREA 0041 el administrador: la politica de privacidad, a mano desde todas las paginas (Google Play).
            09-12 el administrador: en el movil, la franja de abajo pasa de 48 a 62 px para que quepa (el menu, de 44 a 58) */}
        {enlacePrivacidad('pc:whitespace-normal')}
      </footer>
    </div>
  )
}
