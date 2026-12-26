// UBICACION: src/components/LanguageSwitcher.tsx
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES } from '../i18n'
import type { SupportedLanguage } from '../i18n'
import { enlaceA } from '../enlace'

// Banderas dibujadas, para que se vean nitidas a cualquier tamano
const BANDERAS: Record<SupportedLanguage, ReactNode> = {
  es: (
    <>
      <path d="M0 0h60v40H0Z" fill="#c60b1e" />
      <path d="M0 10h60v20H0Z" fill="#ffc400" />
    </>
  ),
  en: (
    <>
      <path d="M0 0h60v40H0Z" fill="#012169" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
      <path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" strokeWidth="3" />
      <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="13" />
      <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="8" />
    </>
  )
}

// caminoEn da la direccion de la pagina actual en cada idioma
export default function LanguageSwitcher({ caminoEn }: { caminoEn: (idioma: SupportedLanguage) => string }) {
  const { t, i18n } = useTranslation()
  const current = i18n.resolvedLanguage as SupportedLanguage | undefined

  return (
    <nav aria-label={t('language.label')} className="flex items-start gap-1 sm:flex-wrap sm:gap-3">
      {[...SUPPORTED_LANGUAGES].reverse().map((code) => {
        const active = current === code
        return (
          <a
            key={code}
            {...enlaceA(caminoEn(code), () => void i18n.changeLanguage(code))}
            lang={code}
            hrefLang={code}
            aria-current={active ? 'true' : undefined}
            aria-label={t(`language.${code}`)}
            className={[
              'group flex flex-col items-center gap-[3px] rounded-md px-[3px] py-[3px] sm:gap-1.5 sm:px-1.5',
              'font-display text-[17px] font-bold uppercase leading-none sm:text-[26px]',
              'cursor-pointer select-none transition-colors duration-200',
              active ? 'text-accent' : 'text-muted hover:text-ink'
            ].join(' ')}
          >
            <svg
              viewBox="0 0 60 40"
              aria-hidden="true"
              className={[
                'h-[26px] w-[39px] rounded-[5px] ring-2 sm:h-[36px] sm:w-[54px] sm:rounded-[7px]',
                active ? 'ring-accent' : 'ring-line group-hover:ring-ink'
              ].join(' ')}
            >
              {BANDERAS[code]}
            </svg>
            {code}
          </a>
        )
      })}
    </nav>
  )
}

