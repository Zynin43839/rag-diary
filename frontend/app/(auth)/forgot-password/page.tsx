'use client'

import { useState } from 'react'
import Link from 'next/link'
import { API_BASE_URL } from '@/lib/config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useT } from '@/lib/i18n'

export default function ForgotPasswordPage() {
  const t = useT()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      // The endpoint answers the same way for a known and an unknown address, so
      // the screen can honestly say "if that address exists".
      await fetch(`${API_BASE_URL}/auth/forgot`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      })
    } finally {
      setLoading(false)
      setSent(true)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <div className="pa-sheet">
        <p className="pa-label">RAG-Diary</p>
        <h1 className="mb-2 font-serif text-2xl font-semibold text-pa-ink">{t('recovery.forgotTitle')}</h1>
        <p className="mb-6 text-sm text-pa-pencil">{t('recovery.forgotLead')}</p>

        {sent ? (
          <div className="space-y-4">
            <p role="status" className="border border-pa-rule bg-pa-sticky p-3 text-sm text-pa-ink">
              {t('recovery.forgotSent')}
            </p>
            <Link href="/login" className="text-pa-inkblue underline">
              {t('recovery.backToLogin')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="pa-label" htmlFor="forgot-email">
              {t('auth.email')}
            </label>
            <Input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? t('recovery.forgotSending') : t('recovery.forgotButton')}
            </Button>
            <p className="text-center text-sm text-pa-pencil">
              <Link href="/login" className="underline">
                {t('recovery.backToLogin')}
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
