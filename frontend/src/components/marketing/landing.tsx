'use client'

import Link from 'next/link'
import { BookOpen, MessageSquareQuote, Palette, Search } from 'lucide-react'
import { useT } from '@/lib/i18n'

/**
 * The public front door. A visitor who has never heard of this project should learn
 * what it is, see it working, and be able to open a demo without signing up. Signed-in
 * readers get the same page with a link straight into their diary.
 */
export default function LandingPage() {
  const t = useT()

  const shots = [
    { src: '/showcase/composer.png', alt: t('landing.shotComposer'), label: t('landing.shotComposer') },
    { src: '/showcase/illustration.jpg', alt: t('landing.shotIllustration'), label: t('landing.shotIllustration') },
    { src: '/showcase/chat.png', alt: t('landing.shotChat'), label: t('landing.shotChat') },
  ]

  const features = [
    { icon: Search, title: t('landing.f1Title'), body: t('landing.f1Body') },
    { icon: MessageSquareQuote, title: t('landing.f2Title'), body: t('landing.f2Body') },
    { icon: Palette, title: t('landing.f3Title'), body: t('landing.f3Body') },
    { icon: BookOpen, title: t('landing.f4Title'), body: t('landing.f4Body') },
  ]

  return (
    <div className="min-h-dvh bg-pa-page text-pa-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <span className="font-serif text-xl font-semibold">RAG-Diary</span>
        <nav className="flex items-center gap-3">
          <Link href="/privacy" className="text-sm text-pa-pencil hover:text-pa-ink">
            {t('landing.privacy')}
          </Link>
          <Link href="/login" className="pa-btn pa-btn-stamp text-sm">
            {t('landing.signIn')}
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16">
        <section className="grid gap-8 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="pa-label">{t('landing.kicker')}</p>
            <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
              {t('landing.title')}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-pa-pencil">
              {t('landing.pitch')}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/login?next=%2Fwrite" className="pa-btn pa-btn-ink">
                {t('landing.tryDemo')}
              </Link>
              <a
                href="https://github.com/Zynin43839/rag-diary"
                className="pa-btn pa-btn-stamp"
                target="_blank"
                rel="noreferrer"
              >
                {t('landing.source')}
              </a>
            </div>

            <p className="mt-6 max-w-xl text-sm text-pa-pencil">{t('landing.noDemo')}</p>
          </div>

          <figure className="rounded-lg border border-pa-rule bg-pa-paper p-3 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shots[0].src} alt={shots[0].alt} className="w-full rounded-md border border-pa-rule" />
            <figcaption className="mt-2 text-xs text-pa-pencil">{shots[0].label}</figcaption>
          </figure>
        </section>

        <section aria-label={t('landing.features')} className="grid gap-4 py-6 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-md border border-pa-rule bg-pa-paper p-5">
              <Icon className="size-5 text-pa-ink" aria-hidden="true" />
              <h2 className="mt-2 font-serif text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-pa-pencil">{body}</p>
            </div>
          ))}
        </section>

        <section aria-label={t('landing.screens')} className="grid gap-4 py-6 sm:grid-cols-2">
          {shots.slice(1).map((shot) => (
            <figure key={shot.src} className="rounded-lg border border-pa-rule bg-pa-paper p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot.src} alt={shot.alt} className="w-full rounded-md border border-pa-rule" />
              <figcaption className="mt-2 text-xs text-pa-pencil">{shot.label}</figcaption>
            </figure>
          ))}
        </section>

        <footer className="mt-8 border-t border-pa-rule pt-5 text-sm text-pa-pencil">
          <p>{t('landing.stack')}</p>
          <p className="mt-2">
            <a href="https://github.com/Zynin43839/rag-diary" className="underline" target="_blank" rel="noreferrer">
              {t('landing.docs')}
            </a>
          </p>
        </footer>
      </main>
    </div>
  )
}
