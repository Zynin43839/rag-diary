'use client'

import { useState } from 'react'
import Link from 'next/link'
import { API_BASE_URL } from '@/lib/config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function ForgotPasswordPage() {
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
        <h1 className="mb-2 font-serif text-2xl font-semibold text-pa-ink">ลืมรหัสผ่าน</h1>
        <p className="mb-6 text-sm text-pa-pencil">
          กรอกอีเมลที่ใช้สมัคร ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้
        </p>

        {sent ? (
          <div className="space-y-4">
            <p role="status" className="border border-pa-rule bg-pa-sticky p-3 text-sm text-pa-ink">
              ถ้าอีเมลนี้มีบัญชีอยู่ ระบบได้ส่งลิงก์ไปแล้ว กรุณาตรวจกล่องจดหมายและโฟลเดอร์สแปม
            </p>
            <Link href="/login" className="text-pa-inkblue underline">
              กลับไปหน้าเข้าสู่ระบบ
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="pa-label" htmlFor="forgot-email">
              อีเมล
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
              {loading ? 'กำลังส่ง…' : 'ส่งลิงก์ตั้งรหัสผ่านใหม่'}
            </Button>
            <p className="text-center text-sm text-pa-pencil">
              <Link href="/login" className="underline">
                กลับไปหน้าเข้าสู่ระบบ
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
