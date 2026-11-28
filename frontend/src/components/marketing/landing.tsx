'use client'

import Link from 'next/link'
import { useT } from '@/lib/i18n'
import { LocaleToggle } from '@/components/layout/locale-toggle'

/**
 * The front page of the product.
 *
 * Two things only: what this is, and the two ways in. The demo credentials, the story,
 * the screenshots and the limits live on the portfolio page, so this page never becomes
 * a second copy of them, and no visitor is sent to read before they can sign in.
 */
export default function LandingPage() {
  const t = useT()

  return (
    <div className="flex min-h-dvh flex-col bg-pa-page text-pa-ink">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5">
        <span className="whitespace-nowrap font-serif text-xl font-semibold">RAG-Diary</span>
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link href="/privacy" className="hidden text-sm text-pa-pencil hover:text-pa-ink sm:inline">
            {t('landing.privacy')}
          </Link>
          <LocaleToggle />
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 pb-20">
        <p className="pa-label">{t('landing.kicker')}</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
          {t('landing.title')}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-pa-pencil sm:text-lg">{t('landing.pitch')}</p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/login?next=%2Fwrite" className="pa-btn pa-btn-ink flex-1 justify-center text-base">
            {t('landing.login')}
          </Link>
          <Link href="/register" className="pa-btn pa-btn-stamp flex-1 justify-center text-base">
            {t('landing.signup')}
          </Link>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-3xl px-5 pb-8 text-xs text-pa-pencil">
        <Link href="/privacy" className="underline sm:hidden">
          {t('landing.privacy')}
        </Link>
      </footer>
    </div>
  )
}
