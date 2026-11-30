'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { API_BASE_URL } from '@/lib/config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useT } from '@/lib/i18n'

/**
 * The recovery link from Supabase carries the short-lived session in the URL
 * fragment (`#access_token=...&refresh_token=...&type=recovery`). A fragment is
 * never sent to a server, so the page reads it, posts the tokens once, and clears
 * the fragment from the address bar.
 */
export default function ResetPasswordPage() {
  const t = useT()
  const router = useRouter()
  const [tokens, setTokens] = useState<{ access: string; refresh: string } | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const access = params.get('access_token')
    const refresh = params.get('refresh_token')
    if (access && refresh) {
      // The fragment only exists in the browser, so it cannot be read during
      // render without a hydration mismatch; one post-mount read is correct.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTokens({ access, refresh })
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!tokens) {
      setError(t('recovery.linkInvalid'))
      return
    }
    if (password.length < 6) {
      setError(t('auth.passwordTooShort'))
      return
    }
    if (password !== confirm) {
      setError(t('auth.passwordMismatch'))
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE_URL}/auth/reset`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          access_token: tokens.access,
          refresh_token: tokens.refresh,
          password,
        }),
      })
      if (!res.ok) {
        setError(t('recovery.linkInvalid'))
        return
      }
      router.push('/login')
    } catch {
      setError(t('recovery.network'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <div className="pa-sheet">
        <p className="pa-label">RAG-Diary</p>
        <h1 className="mb-2 font-serif text-2xl font-semibold text-pa-ink">{t('recovery.resetTitle')}</h1>

        {!tokens ? (
          <div className="space-y-4">
            <p className="text-sm text-pa-clay">{t('recovery.linkExpired')}</p>
            <Link href="/forgot-password" className="text-pa-inkblue underline">
              {t('recovery.requestNew')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="border border-pa-clay bg-pa-page p-3 text-sm text-pa-clay">
                {error}
              </p>
            )}
            <label className="pa-label" htmlFor="reset-password">
              {t('recovery.newPassword')}
            </label>
            <Input
              id="reset-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
            />
            <label className="pa-label" htmlFor="reset-confirm">
              {t('recovery.confirmPassword')}
            </label>
            <Input
              id="reset-confirm"
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? t('recovery.saving') : t('recovery.savePassword')}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
