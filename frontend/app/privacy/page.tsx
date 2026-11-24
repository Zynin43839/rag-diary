import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัว — RAG-Diary",
  robots: { index: false, follow: false },
};

/**
 * Written as a server component: it is static text, it needs no client state,
 * and it must be readable before sign-in.
 */
export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <div className="pa-sheet space-y-6">
        <div>
          <p className="pa-label">RAG-Diary</p>
          <h1 className="font-serif text-3xl font-semibold text-pa-ink">
            นโยบายความเป็นส่วนตัว
          </h1>
          <p className="mt-2 text-sm text-pa-pencil">
            ไดอารี่นี้เป็นพื้นที่ส่วนตัว ข้อความที่เขียนจึงถูกเก็บและใช้เท่าที่จำเป็นต่อการทำงานของระบบ
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">ข้อมูลที่เก็บ</h2>
          <ul className="list-disc space-y-1 pl-5 text-pa-ink">
            <li>อีเมลและรหัสผ่าน (รหัสผ่านถูกจัดการโดย Supabase ระบบนี้ไม่เห็นรหัสผ่าน)</li>
            <li>ข้อความไดอารี่ แท็ก และวันที่ที่เขียน</li>
            <li>อารมณ์ที่เลือกหรือที่ระบบเสนอ พร้อมค่าความเข้มของอารมณ์</li>
            <li>เวกเตอร์ของข้อความ ใช้เพื่อค้นหาด้วยความหมาย</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">เก็บไว้ที่ไหน</h2>
          <p className="text-pa-ink">
            ฐานข้อมูล Supabase ซึ่งเปิด Row Level Security ไว้ทุกตาราง
            บัญชีหนึ่งอ่านได้เฉพาะข้อมูลของบัญชีนั้น ระบบไม่ใช้คีย์ระดับผู้ดูแล (service role)
            จึงไม่มีการข้ามกฎนี้จากฝั่งเซิร์ฟเวอร์
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">ส่งออกไปที่ใด</h2>
          <p className="text-pa-ink">
            ข้อความจะถูกส่งไปยัง Google (Gemini) เฉพาะเมื่อคุณกดยอมรับการใช้ AI เท่านั้น
            ได้แก่ การสร้างเวกเตอร์ตอนบันทึก การค้นหาด้วยความหมาย การสนทนา การสรุป และการสร้างภาพ
            ถ้ายังไม่ยอมรับ ข้อความจะถูกเก็บในฐานข้อมูลโดยไม่ถูกส่งออกไปที่ใด
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">สิ่งที่ไม่เก็บ</h2>
          <ul className="list-disc space-y-1 pl-5 text-pa-ink">
            <li>ภาพที่สร้างขึ้น ไม่ถูกเก็บบนเซิร์ฟเวอร์ เก็บเฉพาะในเบราว์เซอร์ของคุณ</li>
            <li>ไม่มีเครื่องมือวิเคราะห์พฤติกรรม ไม่มีโฆษณา ไม่มีการขายข้อมูล</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">สิทธิของคุณ</h2>
          <ul className="list-disc space-y-1 pl-5 text-pa-ink">
            <li>ดาวน์โหลดข้อมูลทั้งหมดได้จากหน้าตั้งค่า</li>
            <li>ลบบันทึกทั้งหมดได้จากหน้าตั้งค่า การลบนี้ย้อนกลับไม่ได้</li>
            <li>ถอนความยินยอมการใช้ AI ได้ทุกเมื่อ จากนั้นข้อความใหม่จะไม่ถูกส่งออกไป</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold text-pa-ink">ติดต่อ</h2>
          <p className="text-pa-ink">
            หากมีคำถามเกี่ยวกับข้อมูลของคุณ ให้ติดต่อผู้ดูแลระบบผ่านช่องทางที่แจ้งไว้ตอนสมัครใช้งาน
          </p>
        </section>

        <div className="border-t border-pa-rule pt-4">
          <Link href="/login" className="text-pa-inkblue underline">
            กลับไปหน้าเข้าสู่ระบบ
          </Link>
        </div>
      </div>
    </div>
  );
}
