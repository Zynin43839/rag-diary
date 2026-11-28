'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowUpRight, Check, Copy, ShieldCheck } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { LocaleToggle } from '@/components/layout/locale-toggle'

/**
 * The door to the product.
 *
 * A visitor arrives here with one question: do I want to use this? So the page answers
 * only that, offers two ways on (open the app, or read what the project is), and stops.
 * The analysis, the screenshots, the measured numbers and the limits live on the project
 * page; repeating them here would mean two copies that drift apart.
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

  const projectUrl = 'https://oranut-blueprint.vercel.app/project/rag-diary'

  return (
    <div className="flex min-h-dvh flex-col bg-pa-page text-pa-ink">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <span className="whitespace-nowrap font-serif text-xl font-semibold">RAG-Diary</span>
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link href="/privacy" className="hidden text-sm text-pa-pencil hover:text-pa-ink sm:inline">
            {t('landing.privacy')}
          </Link>
          <LocaleToggle />
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 pb-16">
        <p className="pa-label">{t('landing.kicker')}</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
          {t('landing.title')}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-pa-pencil sm:text-lg">{t('landing.pitch')}</p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/login?next=%2Fwrite" className="pa-btn pa-btn-ink flex-1 justify-center text-base">
            {t('landing.gateApp')}
          </Link>
          <a
            href={projectUrl}
            className="pa-btn pa-btn-stamp flex-1 justify-center text-base"
            target="_blank"
            rel="noreferrer"
          >
            {t('landing.gateProject')}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
        <p className="mt-2 text-xs text-pa-pencil">{t('landing.gateProjectNote')}</p>

        <section className="mt-10 rounded-md border border-pa-rule bg-pa-sticky/60 p-5">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-4 text-pa-olive" aria-hidden="true" />
            {t('landing.demoTitle')}
          </p>
          <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 text-sm text-pa-pencil">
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
          <p className="mt-3 text-xs text-pa-pencil">{t('landing.demoHint')}</p>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-3xl px-5 pb-8 text-xs text-pa-pencil">
        <p className="flex flex-wrap gap-4">
          <Link href="/privacy" className="underline sm:hidden">
            {t('landing.privacy')}
          </Link>
          <a href={projectUrl} className="underline" target="_blank" rel="noreferrer">
            {t('landing.caseStudy')}
          </a>
        </p>
      </footer>
    </div>
  )
}
