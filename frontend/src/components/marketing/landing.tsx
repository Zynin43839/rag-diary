'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  BookOpen,
  Check,
  Copy,
  Database,
  MessageSquareQuote,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useT } from '@/lib/i18n'
import { LocaleToggle } from '@/components/layout/locale-toggle'

/**
 * The project's one page.
 *
 * A portfolio reader should be able to understand what this is, see it working, believe
 * the security claims because they carry numbers, and open a populated demo, all without
 * a login of their own.
 */
export default function LandingPage() {
  const t = useT()
  const [copied, setCopied] = useState<'email' | 'password' | null>(null)

  const copy = async (kind: 'email' | 'password', value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(kind)
      setTimeout(() => setCopied(null), 1500)
    } catch {
      setCopied(null)
    }
  }

  const shots = [
    { src: '/showcase/composer.png', label: t('landing.shotComposer') },
    { src: '/showcase/illustration.jpg', label: t('landing.shotIllustration') },
    { src: '/showcase/chat.png', label: t('landing.shotChat') },
  ]

  const features = [
    { icon: Search, title: t('landing.f1Title'), body: t('landing.f1Body') },
    { icon: MessageSquareQuote, title: t('landing.f2Title'), body: t('landing.f2Body') },
    { icon: Palette, title: t('landing.f3Title'), body: t('landing.f3Body') },
    { icon: BookOpen, title: t('landing.f4Title'), body: t('landing.f4Body') },
  ]

  const stack = [
    { icon: Sparkles, title: t('landing.howWebTitle'), body: t('landing.howWebBody') },
    { icon: Database, title: t('landing.howDataTitle'), body: t('landing.howDataBody') },
    { icon: ShieldCheck, title: t('landing.howTrustTitle'), body: t('landing.howTrustBody') },
  ]

  const security = [
    t('landing.sec1'),
    t('landing.sec2'),
    t('landing.sec3'),
    t('landing.sec4'),
  ]

  const numbers = [
    { value: '250', label: t('landing.numGate') },
    { value: '108', label: t('landing.numE2e') },
    { value: '13/13', label: t('landing.numRls') },
    { value: '5.5 s', label: t('landing.numP95') },
  ]

  return (
    <div className="min-h-dvh bg-pa-page text-pa-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <span className="whitespace-nowrap font-serif text-xl font-semibold">RAG-Diary</span>
        <nav className="flex items-center gap-2 sm:gap-3">
          <a
            href="https://github.com/Zynin43839/rag-diary"
            className="hidden text-sm text-pa-pencil hover:text-pa-ink sm:block"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <Link href="/privacy" className="hidden text-sm text-pa-pencil hover:text-pa-ink sm:inline">
            {t('landing.privacy')}
          </Link>
          <LocaleToggle />
          <Link href="/login" className="pa-btn pa-btn-stamp text-sm">
            {t('landing.signIn')}
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16">
        {/* 1. What it is */}
        <section className="grid gap-8 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="pa-label">{t('landing.kicker')}</p>
            <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
              {t('landing.title')}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-pa-pencil">{t('landing.pitch')}</p>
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

            <div className="mt-6 rounded-md border border-pa-rule bg-pa-sticky/60 p-4 text-sm">
              <p className="font-semibold">{t('landing.demoTitle')}</p>
              <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 text-pa-pencil sm:gap-x-4">
                <dt>{t('landing.demoEmail')}</dt>
                <dd className="truncate font-mono text-pa-ink">demo@rag-diary.app</dd>
                <dd>
                  <button
                    type="button"
                    onClick={() => copy('email', 'demo@rag-diary.app')}
                    className="pa-btn pa-btn-ghost px-2 py-1 text-xs"
                    aria-label={t('landing.demoCopy')}
                  >
                    {copied === 'email' ? <Check className="size-4" /> : <Copy className="size-4" />}
                  </button>
                </dd>
                <dt>{t('landing.demoPassword')}</dt>
                <dd className="truncate font-mono text-pa-ink">StarSpace-demo-2026</dd>
                <dd>
                  <button
                    type="button"
                    onClick={() => copy('password', 'StarSpace-demo-2026')}
                    className="pa-btn pa-btn-ghost px-2 py-1 text-xs"
                    aria-label={t('landing.demoCopy')}
                  >
                    {copied === 'password' ? <Check className="size-4" /> : <Copy className="size-4" />}
                  </button>
                </dd>
              </dl>
              <p className="mt-2 text-xs text-pa-pencil">{t('landing.demoHint')}</p>
            </div>
          </div>

          <figure className="rounded-lg border border-pa-rule bg-pa-paper p-3 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shots[0].src} alt={shots[0].label} className="w-full rounded-md border border-pa-rule" />
            <figcaption className="mt-2 text-xs text-pa-pencil">{shots[0].label}</figcaption>
          </figure>
        </section>

        {/* 2. Why */}
        <section className="rounded-lg border border-pa-rule bg-pa-paper p-6">
          <h2 className="font-serif text-2xl font-semibold">{t('landing.problemTitle')}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-pa-pencil">{t('landing.problemBody')}</p>
        </section>

        {/* 3. What it does */}
        <section aria-label={t('landing.features')} className="grid gap-4 py-8 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-md border border-pa-rule bg-pa-paper p-5">
              <Icon className="size-5 text-pa-ink" aria-hidden="true" />
              <h3 className="mt-2 font-serif text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-pa-pencil">{body}</p>
            </div>
          ))}
        </section>

        {/* 4. Screenshots */}
        <section aria-label={t('landing.screens')} className="grid gap-4 sm:grid-cols-2">
          {shots.slice(1).map((shot) => (
            <figure key={shot.src} className="rounded-lg border border-pa-rule bg-pa-paper p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot.src} alt={shot.label} className="w-full rounded-md border border-pa-rule" />
              <figcaption className="mt-2 text-xs text-pa-pencil">{shot.label}</figcaption>
            </figure>
          ))}
        </section>

        {/* 5. How it works */}
        <section className="py-10">
          <h2 className="font-serif text-2xl font-semibold">{t('landing.howTitle')}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {stack.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-md border border-pa-rule bg-pa-paper p-5">
                <Icon className="size-5 text-pa-ink" aria-hidden="true" />
                <h3 className="mt-2 font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-pa-pencil">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Security */}
        <section className="rounded-lg border border-pa-rule bg-pa-paper p-6">
          <h2 className="font-serif text-2xl font-semibold">{t('landing.securityTitle')}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-pa-pencil">{t('landing.securityBody')}</p>
          <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            {security.map((line) => (
              <li key={line} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-pa-olive" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 7. Numbers */}
        <section aria-label={t('landing.resultsTitle')} className="py-10">
          <h2 className="font-serif text-2xl font-semibold">{t('landing.resultsTitle')}</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {numbers.map((n) => (
              <div key={n.label} className="rounded-md border border-pa-rule bg-pa-paper p-4 text-center">
                <dt className="font-serif text-3xl font-semibold">{n.value}</dt>
                <dd className="mt-1 text-xs leading-snug text-pa-pencil">{n.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 8. Limits, stated */}
        <section className="rounded-lg border border-pa-rule bg-pa-sticky/50 p-6">
          <h2 className="font-serif text-2xl font-semibold">{t('landing.limitsTitle')}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-pa-pencil">{t('landing.limitsBody')}</p>
        </section>

        <footer className="mt-10 border-t border-pa-rule pt-5 text-sm text-pa-pencil">
          <p>{t('landing.stack')}</p>
          <p className="mt-2 flex flex-wrap gap-4">
            <a href="https://github.com/Zynin43839/rag-diary" className="underline" target="_blank" rel="noreferrer">
              {t('landing.docs')}
            </a>
            <a
              href="https://oranut-blueprint.vercel.app"
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              {t('landing.caseStudy')}
            </a>
            <Link href="/privacy" className="underline sm:hidden">
              {t('landing.privacy')}
            </Link>
          </p>
        </footer>
      </main>
    </div>
  )
}
