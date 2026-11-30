'use client'

import Link from 'next/link'
import { useT } from '@/lib/i18n'

/**
 * The privacy notice.
 *
 * A client component because the copy follows the language switch; the page that renders
 * it stays a server component so the title and the noindex rule live in metadata.
 */
export default function PrivacyContent() {
  const t = useT()

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="pa-sheet space-y-6">
        <div>
          <p className="pa-label">RAG-Diary</p>
          <h1 className="font-serif text-3xl font-semibold text-pa-ink">{t('privacy.title')}</h1>
          <p className="mt-2 text-sm text-pa-pencil">{t('privacy.lead')}</p>
        </div>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">{t('privacy.whatTitle')}</h2>
          <ul className="list-disc space-y-1 pl-5 text-pa-ink">
            <li>{t('privacy.what1')}</li>
            <li>{t('privacy.what2')}</li>
            <li>{t('privacy.what3')}</li>
            <li>{t('privacy.what4')}</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">{t('privacy.whereTitle')}</h2>
          <p className="text-pa-ink">{t('privacy.whereBody')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">{t('privacy.outTitle')}</h2>
          <p className="text-pa-ink">{t('privacy.outBody')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">{t('privacy.notTitle')}</h2>
          <ul className="list-disc space-y-1 pl-5 text-pa-ink">
            <li>{t('privacy.not1')}</li>
            <li>{t('privacy.not2')}</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">{t('privacy.rightsTitle')}</h2>
          <ul className="list-disc space-y-1 pl-5 text-pa-ink">
            <li>{t('privacy.rights1')}</li>
            <li>{t('privacy.rights2')}</li>
            <li>{t('privacy.rights3')}</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">{t('privacy.contactTitle')}</h2>
          <p className="text-pa-ink">{t('privacy.contactBody')}</p>
        </section>

        <div className="border-t border-pa-rule pt-4">
          <Link href="/login" className="text-pa-inkblue underline">
            {t('privacy.back')}
          </Link>
        </div>
      </div>
    </div>
  )
}
