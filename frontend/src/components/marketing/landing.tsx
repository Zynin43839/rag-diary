'use client'

import Link from 'next/link'
import { MessageSquareQuote, Palette, Search, ShieldCheck } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { LocaleToggle } from '@/components/layout/locale-toggle'

/**
 * The front page of the product.
 *
 * It has one job: show what this is and get someone in. The look carries the identity —
 * the paper, the ink, and above all a painting the app itself produced, because that is
 * the thing no other diary does. The features below are one line each; the measured
 * numbers, the security table and the limits live on the portfolio page, so nothing here
 * has to be kept in sync with them.
 */
const MOODS = [
  { mood: 'joy', color: '#cec58d' },
  { mood: 'trust', color: '#70c285' },
  { mood: 'anticipation', color: '#bc8662' },
  { mood: 'surprise', color: '#7bb8c1' },
  { mood: 'fear', color: '#835393' },
  { mood: 'sadness', color: '#546d96' },
  { mood: 'disgust', color: '#829654' },
  { mood: 'anger', color: '#905551' },
] as const

export default function LandingPage() {
  const t = useT()

  const features = [
    { icon: Search, title: t('landing.f1Title'), body: t('landing.f1Body') },
    { icon: MessageSquareQuote, title: t('landing.f2Title'), body: t('landing.f2Body') },
    { icon: Palette, title: t('landing.f3Title'), body: t('landing.f3Body') },
  ]

  return (
    <div className="min-h-dvh bg-pa-paper text-pa-ink">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <span className="whitespace-nowrap font-serif text-xl font-semibold">RAG-Diary</span>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link href="/privacy" className="hidden text-sm text-pa-pencil hover:text-pa-ink sm:inline">
            {t('landing.privacy')}
          </Link>
          <LocaleToggle />
        </nav>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl gap-12 px-5 pb-14 pt-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16 lg:pb-20 lg:pt-10">
          <div>
            <p className="font-hand text-2xl text-pa-margin">{t('landing.hand')}</p>
            <h1 className="mt-3 text-balance font-serif text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              {t('landing.title')}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-pa-pencil sm:text-lg">
              {t('landing.pitch')}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/login?next=%2Fwrite"
                className="pa-btn pa-btn-ink px-7 text-base sm:min-w-[170px]"
              >
                {t('landing.login')}
              </Link>
              <Link href="/register" className="pa-btn pa-btn-stamp px-7 text-base sm:min-w-[170px]">
                {t('landing.signup')}
              </Link>
            </div>

            <p className="mt-5 flex items-start gap-2 text-sm text-pa-faint">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-pa-olive" aria-hidden="true" />
              <span>{t('landing.trust')}</span>
            </p>
          </div>

          <figure className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -top-3 left-1/2 h-7 w-32 -translate-x-1/2 -rotate-2 border border-pa-rule bg-pa-sticky/85" aria-hidden="true" />
            <div className="rotate-[-1.4deg] rounded-sm border border-pa-rule bg-pa-page p-3 shadow-pin">
              {/* The painting is the largest element above the fold and the LCP candidate,
                  so it is a WebP first (29 KB instead of 116 KB), with the JPEG kept as a
                  fallback, explicit dimensions to reserve the space, and high fetch
                  priority instead of lazy loading. */}
              <picture>
                <source srcSet="/showcase/hero-art-a.webp" type="image/webp" />
                <img
                  src="/showcase/hero-art-a.jpg"
                  alt={t('landing.artAlt')}
                  width={960}
                  height={540}
                  fetchPriority="high"
                  className="w-full rounded-sm"
                />
              </picture>
              <figcaption className="px-1 pb-1 pt-3 font-hand text-xl text-pa-margin">
                {t('landing.artCaption')}
              </figcaption>
            </div>
          </figure>
        </section>

        <section className="border-y border-pa-rule bg-pa-page/70">
          <div className="mx-auto w-full max-w-6xl px-5 py-9">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold">{t('landing.paletteTitle')}</h2>
              <p className="max-w-xl text-sm text-pa-pencil">{t('landing.paletteNote')}</p>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-4">
              {MOODS.map(({ mood, color }) => (
                <li key={mood} className="flex items-center gap-2.5">
                  <span
                    className="size-6 rounded-full border border-pa-ink/15 shadow-paper"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span className="text-sm text-pa-pencil">{t(`mood.${mood}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-6xl gap-5 px-5 py-14 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-lg border border-pa-rule bg-pa-page p-6 shadow-paper">
              <span className="inline-grid size-10 place-items-center rounded-full bg-pa-sticky/70 text-pa-ink">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-serif text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-pa-pencil">{body}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-16">
          <div className="pa-note flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-xl font-semibold">{t('landing.ctaTitle')}</p>
              <p className="mt-1 text-sm text-pa-pencil">{t('landing.ctaNote')}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="pa-btn pa-btn-ink px-6">
                {t('landing.signup')}
              </Link>
              <Link href="/login?next=%2Fwrite" className="pa-btn pa-btn-stamp px-6">
                {t('landing.login')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-xs text-pa-faint">
        <p className="flex flex-wrap items-center gap-4">
          <Link href="/privacy" className="underline">
            {t('landing.privacy')}
          </Link>
          <span>RAG-Diary</span>
        </p>
      </footer>
    </div>
  )
}
