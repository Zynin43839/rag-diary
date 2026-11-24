# เชื่อม Supabase สำหรับ RAG-Diary

คู่มือสั้นสำหรับสร้างโปรเจกต์ใหม่และตรวจว่า API ใช้งานได้จริง

## สถานะปัจจุบัน

โปรเจกต์เดิม `okntmamtcgeqnzzjxbvo.supabase.co` ไม่มีอยู่ใน DNS แล้ว (ถูกลบหรือถูกระงับ)
ทุกคำขอที่ต้องใช้ auth และฐานข้อมูลจึงล้มเหลว ต้องสร้างโปรเจกต์ใหม่แล้วใส่ค่าใหม่

## ขั้นตอน

### 1. สร้างโปรเจกต์

1. เข้า supabase.com แล้ว New project
2. ตั้งชื่อ เช่น `rag-diary`, เลือก region ใกล้ไทย (Singapore)
3. ตั้งรหัสผ่านฐานข้อมูลให้แข็งแรง แล้วเก็บไว้ (ใช้ในขั้นที่ 3)

### 1.1 ตัวเลือกตอนสร้างโปรเจกต์ (Automate RLS)

ถ้าในหน้าสร้างโปรเจกต์มีตัวเลือกเหล่านี้ ให้ตั้งตามนี้

| ตัวเลือก | ตั้งเป็น | เหตุผล |
| --- | --- | --- |
| Automatically enable RLS for new tables | เปิดได้ (ไม่บังคับ) | เป็น event trigger ที่เปิด RLS ให้ตารางใหม่ทุกตาราง ไม่ได้แทนนโยบายของเรา |
| Automatically expose new tables | เปิด (ค่าเริ่มต้น) | ถ้าปิด ต้อง grant สิทธิ์ให้ anon/authenticated เองใน schema เพิ่ม |
| Enable Data API | เปิด | API ต้องเรียกผ่าน REST |

ตัวเลือก Automate RLS **ไม่เปลี่ยนค่าที่ต้องใส่ใน `.env`** เพราะมันทำงานฝั่งฐานข้อมูลเท่านั้น
สิ่งที่ต้องใส่ยังมีสามค่าเหมือนเดิม คือ `SUPABASE_URL`, `SUPABASE_ANON_KEY` และ `SUPABASE_DB_URL`

`schema.sql` ของโปรเจกต์เปิด RLS และสร้างนโยบาย 4 ข้อไว้แล้ว การเปิดตัวเลือกนี้ซ้ำจึงไม่มีผลข้างเคียง
(คำสั่ง `enable row level security` เรียกซ้ำได้ ไม่ error)

### 2. คัดลอกค่า API

Project Settings → API

- Project URL → `SUPABASE_URL`
- anon public key → `SUPABASE_ANON_KEY`

API ใช้ anon key เท่านั้น โดยตั้งใจ เพื่อให้ Row Level Security ทำงานทุกคำขอ
ไม่ต้องใส่ service_role key ในไฟล์ `.env`

### 3. คัดลอก connection string

Project Settings → Database → Connection string → URI

จะได้หน้าตาแบบนี้ (แทน `<password>` ด้วยรหัสจริง)

```
postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
```

ใช้เฉพาะสคริปต์ `apply:schema` ไม่ได้ถูกใช้ตอนรัน API

### 4. ใส่ค่าใน `server/.env`

```
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_DB_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
OPENAI_API_KEY=<คีย์เดิม>
FRONTEND_ORIGIN=http://localhost:3000
```

### 5. สร้างตาราง ดัชนี ฟังก์ชัน และ RLS

```powershell
cd server
bun run apply:schema
```

ถ้าไม่ต้องการใช้สคริปต์ ให้เปิด `server/src/lib/schema.sql` แล้ววางใน SQL Editor ของ Supabase
แล้วกด Run (ได้เฉพาะโครงเริ่มต้น ยังต้องรัน migration ต่อตามข้อ 5.1)

สคริปต์จะสร้าง

- ตาราง `diary_entries` พร้อมคอลัมน์เวกเตอร์ 1536 มิติ
- ดัชนี btree บน `user_id` และ HNSW บน `embedding`
- ฟังก์ชัน `match_diary_entries` และ `search_diary_entries`
- นโยบาย RLS 4 ข้อ (select, insert, update, delete)

### 5.1 รัน migration ต่อตามลำดับ

`schema.sql` เป็นเพียงโครงเริ่มต้น ตาราง ดัชนี และนโยบายที่เพิ่มมาทีหลังอยู่ใน
`server/migrations/` ทั้งหมด ลำดับที่ถูกต้องอยู่ใน `server/migrations/README.md`
(11 ไฟล์) สรุปคือ

```powershell
cd server
bun run apply:schema migrations/2026-11-05_rate_limit.sql
bun run apply:schema migrations/2026-11-14_rate_limit_per_route.sql
bun run apply:schema migrations/2026-11-14_mood_palette.sql
bun run apply:schema migrations/2026-11-14_mood_palette_v2.sql
bun run apply:schema migrations/2026-11-15_mood_states_v3.sql
bun run apply:schema migrations/2026-11-15_shape_library.sql
bun run apply:schema migrations/2026-11-23_mood_states_v4.sql
bun run apply:schema migrations/2026-11-23_rls_performance.sql
bun run apply:schema migrations/2026-11-23_ip_rate_limit.sql
bun run apply:schema migrations/2026-11-23_fts_index.sql
bun run apply:schema migrations/2026-11-23_vector_search_tuning.sql
```

ทุกไฟล์รันซ้ำได้ไม่เสียหาย ยกเว้นไฟล์สุดท้ายที่ต้องมี extension `vector` ก่อน
(บน Supabase มีอยู่แล้ว) ถ้ารันบน Postgres เปล่าที่ไม่มี pgvector ให้ข้ามไฟล์สุดท้าย

### 6. ตรวจการเชื่อมต่อและสิทธิ์

```powershell
cd server
bun run check:supabase   # host, ตาราง, ฟังก์ชันค้นหา 2 ตัว
bun run check:rls        # RLS แยกผู้ใช้จริง และตัวจำกัดอัตรา
bun run check:health     # query ตัวเดียวกับ /health?deep=1
```

อีกทางที่อ่านอย่างเดียวล้วน ๆ คือ `server/scripts/verify-schema.sql`
นำไปวางในหน้า SQL Editor แล้วกด Run (ทุกคำสั่งเป็น SELECT อ่าน catalog)
ผลลัพธ์มีคอลัมน์ `claim`, `pass`, `detail` ทุกแถวต้องเป็น `true`
แถวใดเป็น `false` แปลว่าข้อความใน `claim` ไม่จริง และ `detail` บอกว่าพบอะไรแทน

`check:rls` สมัครบัญชีชั่วคราว 2 บัญชี ให้ A เขียนบันทึก 1 แถว
แล้วลองอ่าน แก้ และลบด้วย B ทุกครั้งต้องได้ 0 แถว
จากนั้นตรวจว่า `search_diary_entries` และ `match_diary_entries`
ไม่คืนแถวของอีกบัญชี และ `check_ip_rate_limit` ปล่อยผ่าน 2 ครั้งแล้วปฏิเสธครั้งที่ 3

ผลที่ต้องการ: `RESULT: PASS` ทั้งสามสคริปต์
หลังรันเสร็จให้ลบบัญชีทดสอบใน Authentication แล้วเลือก Users (ค้นหา `qa-rls-`)

สคริปต์จะไม่ยอมรันถ้า `SUPABASE_ANON_KEY` เป็น service-role key
เพราะคีย์นั้นข้าม RLS ทั้งหมด ผลทดสอบจะผ่านโดยไม่ได้พิสูจน์อะไร

ถ้ายังไม่มีโปรเจกต์ Supabase แต่ต้องการตรวจว่า policy ถูกจริงไหม
ใช้ PostgreSQL ในเครื่องได้ (สคริปต์จะแทนที่เฉพาะส่วนที่ต้องใช้ pgvector
และหยุดทันทีถ้าโครงสร้างไฟล์ schema เปลี่ยนไป)

```powershell
# เทอร์มินัล 1 - cluster ชั่วคราว port 5433 ไม่กระทบ cluster ที่ใช้อยู่
& "C:\Program Files\PostgreSQL\17\bin\initdb.exe" -D "$env:TEMP\pgrls\data" -U postgres -A trust -E UTF8
& "C:\Program Files\PostgreSQL\17\bin\postgres.exe" -D "$env:TEMP\pgrls\data" -p 5433

# เทอร์มินัล 2
python design-notes/local_rls_check.py --port 5433
python design-notes/local_rls_check.py --port 5433 --mutate   # ต้อง FAIL
```

ผลที่ต้องการ: รอบแรก PASS รอบ `--mutate` FAIL ถ้ารอบ `--mutate` ยัง PASS
แปลว่าเทสต์ไม่ได้ตรวจอะไรเลย

### 7. ทดสอบเส้นทางข้อมูลผ่าน API จริง

```powershell
# เทอร์มินัล 1
cd server; bun run dev

# เทอร์มินัล 2
cd frontend; bun dev
```

เปิด `http://localhost:3000` แล้วทำตามลำดับนี้
สมัครบัญชี ล็อกอิน เขียนบันทึก 1 รายการ ค้นหาด้วยความหมาย เปิดแชต ถามคำถามหนึ่งครั้ง
ดาวน์โหลดข้อมูลจากหน้าตั้งค่า แล้วลบบันทึกทั้งหมด

จากนั้นเปิดสองเบราว์เซอร์ที่ล็อกอินคนละบัญชี
บันทึกของอีกฝ่ายต้องไม่ปรากฏในรายการ และค้นหาด้วยคำเดียวกันต้องไม่เจอ

## หมายเหตุ

- ถ้า `check:rls` ขึ้น `ENOTFOUND` แปลว่า host ของโปรเจกต์ไม่มีอยู่จริง
  ไม่ใช่ปัญหาอินเทอร์เน็ต เพราะ DNS ของ Supabase ไม่มี wildcard
  ถ้าไม่มี record แปลว่า ref ผิด หรือโปรเจกต์ถูกลบหรือย้ายองค์กร
  ให้คัดลอก Project URL จาก Settings แล้วเลือก API มาใส่ `server/.env` ใหม่
  ถ้าเป็น `ECONNREFUSED` หรือ timeout แบบมี record อยู่ นั่นจึงจะเป็นปัญหาเครือข่าย
- ถ้า `check:supabase` ยังขึ้น DNS error แปลว่า URL ผิดหรือโปรเจกต์ยังไม่พร้อม
- ถ้าตารางไม่พบ ให้รัน `apply:schema` ซ้ำ ไฟล์ SQL เขียนแบบ idempotent อยู่แล้ว
- ห้าม commit ไฟล์ `.env` ขึ้น git
- สคริปต์ตรวจทั้งหมดอยู่ใน `server/scripts/` ไม่ใช่โฟลเดอร์ชั่วคราว จึงรันซ้ำได้บนเครื่องอื่นหลัง clone
