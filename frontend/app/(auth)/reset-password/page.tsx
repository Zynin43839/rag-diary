'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { API_BASE_URL } from '@/lib/config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

/**
 * The recovery link from Supabase carries the short-lived session in the URL
 * fragment (`#access_token=...&refresh_token=...&type=recovery`). A fragment is
 * never sent to a server, so the page reads it, posts the tokens once, and clears
 * the fragment from the address bar.
 */
export default function ResetPasswordPage() {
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
      setError('ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่')
      return
    }
    if (password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
      return
    }
    if (password !== confirm) {
      setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน')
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
        setError('ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่')
        return
      }
      router.push('/login')
    } catch {
      setError('เชื่อมต่อไม่ได้ กรุณาลองใหม่อีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-16">
      <div className="pa-sheet">
        <p className="pa-label">RAG-Diary</p>
        <h1 className="mb-2 font-serif text-2xl font-semibold text-pa-ink">ตั้งรหัสผ่านใหม่</h1>

        {!tokens ? (
          <div className="space-y-4">
            <p className="text-sm text-pa-clay">
              ลิงก์นี้ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่อีกครั้ง
            </p>
            <Link href="/forgot-password" className="text-pa-inkblue underline">
              ขอลิงก์ใหม่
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
              รหัสผ่านใหม่
            </label>
            <Input
              id="reset-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="อย่างน้อย 6 ตัวอักษร"
            />
            <label className="pa-label" htmlFor="reset-confirm">
              ยืนยันรหัสผ่านใหม่
            </label>
            <Input
              id="reset-confirm"
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'กำลังบันทึก…' : 'บันทึกรหัสผ่านใหม่'}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
