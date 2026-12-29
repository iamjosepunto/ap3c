// UBICACION: src/rutas-guia.d.ts
// Lo genera vite.config.ts (rutasGuia) a partir de public/guia-web/<idioma>.json
declare module 'virtual:rutas-guia' {
  export const RUTAS_GUIA: Record<import('./i18n').SupportedLanguage, import('./guia/tipos').Ruta[]>
  export const VERSION_GUIA: Record<import('./i18n').SupportedLanguage, string> // cambia cuando cambian los datos
}
