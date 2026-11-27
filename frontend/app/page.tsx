import type { Metadata } from 'next'
import Landing from '@/components/marketing/landing'

/**
 * The one page meant to be found by a search engine or shared without a login.
 * Everything behind it stays noindex (see app/robots.ts and the root layout).
 */
export const metadata: Metadata = {
  title: 'RAG-Diary — ค้นความทรงจำด้วยความหมาย',
  description:
    'ไดอารี่ที่ค้นด้วยความหมาย พูดคุยกับบันทึกของตัวเอง และวาดภาพจากอารมณ์ ตัวอย่างใช้งานได้ทันทีด้วยบัญชีเดโม',
  robots: { index: true, follow: true },
}

export default function Page() {
  return <Landing />
}
