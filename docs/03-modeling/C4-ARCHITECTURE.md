# สถาปัตยกรรมระบบ (C4): RAG-Diary

> แบบจำลองสถาปัตยกรรมสามระดับ ได้แก่ Context Container และ Component พร้อมตารางเทคโนโลยี
> ที่ใช้จริง และข้อสังเกตเชิงสถาปัตยกรรมที่ควรปิดในรอบถัดไป

## 1. Document Control

| หัวข้อ | รายละเอียด |
| --- | --- |
| ชื่อเอกสาร | สถาปัตยกรรมระบบ (C4) |
| เวอร์ชัน | 1.1 |
| วันที่จัดทำ | 15 ตุลาคม 2569 |
| ผู้จัดทำ | Business Analyst / System Analyst (เจ้าของผลงาน) |
| สถานะ | ผ่านการตรวจทานรอบ 1 (25 ตุลาคม 2569) |
| ปรับปรุงล่าสุด | 7 ธันวาคม 2569 (runtime จริง โมดูล consent/รูปภาพ/เดโม และรายการคอมโพเนนต์ครบ; เรียงเลขภาพใหม่และเพิ่มขีดจำกัดการลบ) |
| เอกสารที่เกี่ยวข้อง | DATA-MODEL, SEQUENCE-DIAGRAMS, ADR, NFR-SPEC |

## 2. Purpose และ Scope

เอกสารนี้ตอบคำถามว่า "ระบบนี้ประกอบด้วยส่วนไหน ส่วนไหนคุยกับส่วนไหน และขอบเขตของแต่ละส่วนคืออะไร" เพื่อให้ผู้อ่านเห็นภาพรวมได้ในหน้าเดียวก่อนลงรายละเอียด

ขอบเขต: สถาปัตยกรรมระดับ Context Container และ Component
นอกขอบเขต: model ข้อมูล (อยู่ใน DATA-MODEL) ลำดับข้อความละเอียด (อยู่ใน SEQUENCE-DIAGRAMS) และการตัดสินใจเชิงสถาปัตยกรรมรายข้อ (อยู่ใน ADR)

## 3. เทคโนโลยีที่ใช้จริง

| ชั้น | เทคโนโลยี | บทบาท |
| --- | --- | --- |
| Frontend | Next.js App Router + React + TypeScript (Bun ใช้ในงานพัฒนา) | เรนเดอร์หน้าจัดการสถานะฝั่งไคลเอนต์ |
| UI | Tailwind CSS + TanStack Query | ออกแบบสไตล์และจัดการข้อมูลแบบ cache |
| Backend | ElysiaJS บน Node + TypeScript (รันในเครื่องด้วย Bun) | ให้บริการ API และตรรกะธุรกิจ |
| Database | Supabase Postgres + pgvector (HNSW) | เก็บข้อมูลและดัชนีเวกเตอร์ |
| Security | Supabase Row Level Security | แยกข้อมูลระดับผู้ใช้ |
| Identity | Supabase Auth | ยืนยันตัวตนและจัดการเซสชัน |
| AI | Google Gemini (embeddings, chat, image) | สร้างเวกเตอร์ สร้างคำตอบ และสร้างภาพเมื่อเปิดใช้ ส่วนภาพจากอารมณ์วาดบนเซิร์ฟเวอร์เอง |

## 4. Level 1: Context

![ภาพที่ 1: C4 Level 1 – System Context](../assets/diagrams/d11-c4-l1.png)

- ผู้เยี่ยมชม: ยังไม่มีบัญชี ใช้ได้เฉพาะการลงทะเบียน เข้าสู่ระบบ และขอลิงก์กู้รหัสผ่าน
- ผู้ใช้ทั่วไป: เจ้าของบันทึกทั้งหมดที่ระบบจัดการ
- Google Gemini: ให้บริการสร้างเวกเตอร์ สร้างคำตอบ และสร้างภาพ
- Supabase: ให้บริการฐานข้อมูลและระบบยืนยันตัวตน

## 5. Level 2: Container

![ภาพที่ 2: C4 Level 2 – Container](../assets/diagrams/d11-c4-l2.png)

- Frontend: แสดงหน้าจอ จัดการเซสชัน และส่งคำขอ API
- API Server: ตรรกะธุรกิจทั้งหมดของระบบ แยกเป็นโมดูล auth, notes, ai, data, image, consent และ demo
- Database: เก็บบันทึก ดัชนีเวกเตอร์ และบังคับการแยกข้อมูลด้วย RLS
- Supabase Auth: ยืนยันตัวตนและออกเซสชัน
- Google Gemini: ประมวลผล AI ทั้งสามด้านเมื่อเปิดใช้
- ภาพวาดจากอารมณ์: วาดบนเซิร์ฟเวอร์ด้วย skia-canvas ไม่เรียกผู้ให้บริการ
- บันทึกความยินยอม: ตาราง append-only ที่ API อ่านก่อนส่งข้อมูลออกทุกครั้ง

## 6. Level 3: Component

![ภาพที่ 3: C4 Level 3 – Component](../assets/diagrams/d11-c4-l3.png)

| Component | ไฟล์ | ความรับผิดชอบ | กรณีใช้งานที่เกี่ยวข้อง |
| --- | --- | --- | --- |
| authRoutes | modules/user/auth.ts | ลงทะเบียน เข้าสู่ระบบ ออกจากระบบ กู้รหัสผ่าน และตรวจเซสชัน | UC-01 |
| noteRoutes | modules/notes/note.ts | สร้าง อ่าน แก้ไข และลบบันทึก | UC-02, UC-03 |
| aiRoutes | modules/ai/ai.ts | ค้นหาเชิงความหมาย ถามตอบ สรุปอารมณ์ และสร้างภาพ | UC-04, UC-05 |
| rag.ts | modules/ai/rag.ts | สร้าง embedding จากเนื้อหาบันทึก | UC-02 |
| authGuard | lib/auth.ts | ตรวจเซสชันจาก cookie httpOnly (รับ Bearer token เป็นทางถอย) และผูกไคลเอนต์ฐานข้อมูลตามสิทธิ์ผู้ใช้ | ทุก UC ที่เข้าถึงข้อมูล |
| error.ts | lib/error.ts | แปลงข้อผิดพลาดเป็นรูปแบบที่ส่งกลับ API | ทุก UC |
| db client | lib/db.ts | เชื่อมต่อฐานข้อมูลและรันคำสั่ง | ทุก UC ที่เข้าถึงข้อมูล |
| dataRoutes | modules/data/data.ts | ส่งออกเป็น JSON และลบทั้งหมดในคำสั่งเดียว | UC-06 |
| imageRoutes | modules/image/image.ts | วาดภาพจากอารมณ์บนเซิร์ฟเวอร์ ไม่ส่งข้อมูลออก | UC-03 |
| consentRoutes | modules/consent/consent.ts | อ่าน บันทึก และถอนความยินยอม พร้อมบังคับใช้ที่ API | UC-02, UC-04, UC-05, UC-06 |
| demoRoutes | modules/demo/demo.ts | รีเซ็ตบัญชีเดโมด้วย secret ของเครื่อง | ไม่ผูก UC (งานดูแลระบบ) |
| index-entry.ts | lib/index-entry.ts | ตัดสินว่าจะสร้างเวกเตอร์หรือไม่ และคืนสถานะดัชนี | UC-02 |
| rate-limit.ts | lib/rate-limit.ts | จำกัดอัตราต่อผู้ใช้และต่อ IP | ทุก UC |
| ai-config.ts | lib/ai-config.ts | ชื่อโมเดลและคีย์ของผู้ให้บริการ | UC-02, UC-04, UC-05 |
| demo-mode.ts | lib/demo-mode.ts | สวิตช์ sample-only และสวิตช์ภาพจาก prompt | UC-02, UC-04, UC-05 |
| image renderer | lib/image/render.ts | วาดภาพ Abstract จากค่าอารมณ์ | UC-03 |

## 7. ข้อสังเกตเชิงสถาปัตยกรรม

| ประเด็น | สถานะปัจจุบัน | ข้อเสนอ |
| --- | --- | --- |
| รูปแบบระบบ | Modular monolith แยกตาม module ตามหน้าที่ | รักษาไว้จนกว่าจะมีเหตุผลให้แยกเป็นบริการ |
| การเก็บเวกเตอร์ | pgvector พร้อมดัชนี HNSW | เหมาะกับสเกลของเวอร์ชัน 1.0 |
| การแยกข้อมูล | บังคับด้วย RLS ที่ฐานข้อมูล | ควรทดสอบการแยกข้อมูลเป็นกรณีพิเศษเสมอ |
| การเก็บ token | cookie แบบ httpOnly ผ่าน same-origin proxy (ADR-10) | JavaScript อ่านไม่ได้ ต้อง proxy ผ่าน Next.js ทุกคำขอ |
| การป้องกันปลายทาง | จำกัดอัตราต่อผู้ใช้เปิดใช้แล้ว (search 60, chat 20, summarize 20, imagine 5, notes อ่าน/เขียน 60, notes ลบ 30, image 5, index 6, export 10, ลบทั้งหมด 5 ต่อนาที) | ตรวจแล้ว 12 พ.ย. 2569: คำขอที่ 6 ของ /ai/imagine ได้ 429 พร้อม Retry-After 60 |

## 8. References

| เอกสาร | ความสัมพันธ์ |
| --- | --- |
| DATA-MODEL | โครงสร้างข้อมูลที่ container จัดการ |
| SEQUENCE-DIAGRAMS | ลำดับข้อความระหว่าง component |
| ADR | เหตุผลของการเลือกแต่ละเทคโนโลยี |
| NFR-SPEC | ตัวชี้วัดที่สถาปัตยกรรมต้องรองรับ |
