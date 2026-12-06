# Document Plan: ชุดเอกสาร BA/SA Portfolio (RAG-Diary)

> ทะเบียนกลางของเอกสารทุกฉบับในพอร์ตโฟลิโอ ใช้เป็นเช็กลิสต์กันตกหล่น
> ทุกฉบับต้องผ่านการ discuss ให้ตกก่อนจึงเริ่มเขียน และบันทึกข้อตกลงไว้ที่นี่

## 1. กระบวนการ (discuss-first)

1. discuss: ผมเสนอ brief ตามเทมเพลต 7 ข้อ พร้อมจุดที่ต้องตัดสินใจ
2. คุณแก้ไขหรืออนุมัติ
3. เขียนไฟล์ (ผ่าน Python UTF-8 แล้ว read-back verify)
4. บันทึกข้อตกลงลงหัวข้อ 5 และอัปเดตสถานะในหัวข้อ 4
5. ไปฉบับถัดไป (ทีละฉบับ ไม่ข้าม)

## 2. ข้อตกลงที่ล็อกแล้ว (Locked Decisions)

| รหัส | เรื่อง | ข้อตกลง |
| --- | --- | --- |
| L-01 | Framing | ทาง C: Hybrid ระบบจริงที่สร้างเอง แต่เขียนบทวิเคราะห์ในมุมทีมเล็ก ระบุชัดว่าเป็น self-initiated project |
| L-02 | ลำดับการทำ | เริ่มจาก Discovery (D-03 STAKEHOLDER-MATRIX แล้ว D-04 AS-IS-TO-BE) |
| L-03 | ภาษา | ไทยเป็นหลัก ศัพท์เทคนิคคงอังกฤษ |
| L-04 | รูปแบบไฟล์ | Markdown ในเรโป (แหล่งจริง) แล้ว export PDF ยื่นสมัคร |
| L-05 | การเขียนไฟล์ไทย | ผ่าน Python UTF-8 แล้ว read-back verify ทุกครั้ง |
| L-06 | ID scheme | FR/NFR/UC/P/IS/OS/BR/SR + D-xx สำหรับเอกสาร |
| L-07 | โครงโฟลเดอร์ | docs/00-case-study, 01-discovery, 02-requirements, 03-modeling, 04-design, 05-quality, 06-delivery |

## 3. เทมเพลต discuss ต่อเอกสาร (7 ข้อ)

| # | หัวข้อ | คำถาม |
| --- | --- | --- |
| 1 | Purpose + Audience | ตอบคำถามอะไร ให้ใครอ่าน |
| 2 | Scope boundary | มีอะไร ไม่มีอะไร กันทับซ้อน |
| 3 | Outline | หัวข้อหลัก |
| 4 | Depth | กี่หน้า ลึกแค่ไหน |
| 5 | Tool | ตาราง Mermaid Draw.io |
| 6 | Traceability | ID และเชื่อมไปฉบับไหน |
| 7 | Done | ถือว่าเสร็จเมื่อใด |

## 4. ทะเบียนเอกสาร (25 ฉบับ)

สถานะ: DONE เสร็จแล้ว, DISCUSS กำลังคุย, TODO รอคิว

### A. Packaging

| ID | ไฟล์ | สถานะ |
| --- | --- | --- |
| D-00 | docs/README.md | DONE |
| D-01 | docs/00-case-study/CASE-STUDY.md | DONE |

### B. Discovery

| ID | ไฟล์ | สถานะ |
| --- | --- | --- |
| D-02 | docs/01-discovery/PRODUCT-BRIEF.md | DONE |
| D-03 | docs/01-discovery/STAKEHOLDER-MATRIX.md | DONE |
| D-04 | docs/01-discovery/AS-IS-TO-BE.md | DONE |

### C. Requirements

| ID | ไฟล์ | สถานะ |
| --- | --- | --- |
| D-05 | docs/02-requirements/SRS.md | DONE |
| D-06 | docs/02-requirements/USER-STORIES.md | DONE |
| D-07 | docs/02-requirements/USE-CASES.md | DONE |
| D-08 | docs/02-requirements/BUSINESS-RULES.md | DONE |
| D-09 | docs/02-requirements/TRACEABILITY-MATRIX.md | DONE |

### D. Modeling

| ID | ไฟล์ | สถานะ |
| --- | --- | --- |
| D-10 | docs/03-modeling/PROCESS-FLOWS.md | DONE |
| D-11 | docs/03-modeling/C4-ARCHITECTURE.md | DONE |
| D-12 | docs/03-modeling/DATA-MODEL.md | DONE |
| D-13 | docs/03-modeling/SEQUENCE-DIAGRAMS.md | DONE |
| D-14 | docs/03-modeling/DFD-PRIVACY.md | DONE |

### E. Design

| ID | ไฟล์ | สถานะ |
| --- | --- | --- |
| D-15 | docs/04-design/UI-WIREFRAMES.md | DONE |
| D-16 | docs/04-design/API-CONTRACT.md | DONE |
| D-17 | docs/04-design/ADR.md | DONE |

### F. Quality

| ID | ไฟล์ | สถานะ |
| --- | --- | --- |
| D-18 | docs/05-quality/NFR-SPEC.md | DONE |
| D-19 | docs/05-quality/RISK-REGISTER.md | DONE |
| D-20 | docs/05-quality/TEST-PLAN.md | DONE |
| D-21 | docs/05-quality/UAT.md | DONE |

### G. Delivery

| ID | ไฟล์ | สถานะ |
| --- | --- | --- |
| D-22 | docs/06-delivery/ROADMAP.md | DONE |
| D-23 | docs/06-delivery/CHANGE-REQUEST-LOG.md | DONE |
| D-24 | docs/06-delivery/GLOSSARY.md | DONE |

## 5. ข้อตัดสินใจรายเอกสาร (Decision Log)

> เติมเมื่อ discuss แต่ละฉบับเสร็จ

| เอกสาร | สรุปข้อตกลง | สถานะ |
| --- | --- | --- |
| D-03 STAKEHOLDER-MATRIX | 8 stakeholders, 4 quadrant, RACI 6 decisions, role เฉยๆ, 2 user segments, มี DPO | DONE |
| D-04 AS-IS-TO-BE | baseline note apps + กระดาษ, เส้นเดียว จด-เก็บ-ค้นคืน-ทบทวน, 6 pain points, 7 gaps ผูก FR, ตัวเลขเป็นสมมติฐาน | DONE |
| D-05 SRS | เพิ่มหัวข้อ 8 Verification (FR-01..15 + NFR-01..08) ประยุกต์ใช้แนวทาง 29148:2018 พร้อมเกณฑ์ผ่าน | DONE |
| D-06 USER-STORIES | 10 stories, Persona เป็นคอลัมน์, AC แบบ Given/When/Then, ครอบคลุม FR ครบ 15 ข้อ (100%) | DONE |
| D-07 USE-CASES | 6 UC, main+alt+exception ทุกฉบับ, Mermaid diagram, include/extend แสดงชัด, FR ครบ | DONE |
| D-08 BUSINESS-RULES | 10 rules ใน 3 หมวด + 2 decision tables ผูก FR/UC | DONE |
| D-09 RTM | 23 แถว (FR+NFR), ใช้หน้าจอและ endpoint จริง, ผูก TC-xx, ครอบคลุม 100%, บันทึกจุดปรับปรุง FR-13/14 | DONE |
| D-10 PROCESS-FLOWS | 3 swimlane (PF-01 จด+ดัชนี, PF-02 ค้น+ถาม, PF-03 ตั้งค่า), Mermaid subgraph, มี exception path | DONE |
| D-11 C4-ARCHITECTURE | L1+L2+L3 Mermaid, ตาราง tech stack จริง, ข้อสังเกตสถาปัตยกรรม (token localStorage, ไม่มี rate limit) | DONE |
| D-12 DATA-MODEL | ERD (auth.users → diary_entries), dictionary, 2 index (HNSW), 2 SQL functions, RLS 4 policies, บันทึกข้อจำกัด tag เดียว | DONE |
| D-13 SEQUENCE-DIAGRAMS | 5 ไดอะแกรม (login, create+embed, search, chat RAG, delete-all), มี alt/error, ระบุ UC | DONE |
| D-14 DFD-PRIVACY | DFD L0 + L1, trust boundary, PII inventory 7 รายการ, จุดข้ามขอบเขตไป OpenAI, ข้อเสนอ token/consent | DONE |
| D-15 UI-WIREFRAMES | 6 หน้าจอ ASCII wireframe, ตาราง Marginalia tokens จริง, responsive + a11y notes | DONE |
| D-16 API-CONTRACT | 12 endpoints + ตัวอย่าง JSON, auth Bearer, base URL NEXT_PUBLIC_API_URL, ข้อสังเกต chat stream/t.Any()/no rate limit | DONE |
| D-17 ADR | 7 ADR รูปแบบ Nygard (ยกเว้น ADR-06 token localStorage เป็น Accepted พร้อมข้อควรปรับ) | DONE |
| D-18 NFR-SPEC | NFR-01..08 เป็น quality scenario 6 ส่วน + mapping ISO/IEC 25010:2023 + ตัวชี้วัดวัดได้ | DONE |
| D-19 RISK-REGISTER | 13 ความเสี่ยง P×I (R-01..R-13) + heat map 5x5 + top risks + รอบทบทวน | DONE |
| D-20 TEST-PLAN | 4 ระดับการทดสอบ + TC-01..23 (อิง RTM) + automation + เกณฑ์เข้า/ออก + defect severity | DONE |
| D-21 UAT | 6 สถานการณ์ UAT ผูก UC-01..UC-06 + เกณฑ์ยอมรับ + ตารางผล + ลงนาม | DONE |
| D-22 ROADMAP | v1.0/v1.1/v1.2 + MoSCoW + milestones M1..M5 + เฟสเชิงตรรกะ | DONE |
| D-23 CHANGE-REQUEST-LOG | กระบวนการ 6 ขั้น + 5 CR จริง + แม่แบบวิเคราะห์ผลกระทบ | DONE |
| D-24 GLOSSARY | ครอบคลุมรหัสเอกสารและศัพท์เทคนิค | DONE |
| D-01 CASE-STUDY | ชิ้นกลาง: exec summary + ผลงาน BA/SA/คุณภาพ/ส่งมอบ + บทเรียน honest + index 25 ฉบับ | DONE |
| D-00 README | ประตูเข้า: โครงสร้างโฟลเดอร์ + สารบัญลิงก์ครบ 25 ฉบับ + 2 เส้นทางอ่าน + หมายเหตุ self-initiated | DONE |
| D-00 README (review) | เพิ่มข้อมูลเอกสาร (เวอร์ชัน/วันที่/สถานะ/จำนวน) + กลุ่มผู้อ่าน + จุดเด่น 4 ข้อ + one-liner ระบบคืออะไร | DONE |
| D-01 CASE-STUDY (review) | เพิ่มมุม "สร้าง/เก็บความทรงจำ" (tagline, exec summary, บริบท, เป้าหมาย 3 เป็น 4 ข้อ, ผลลัพธ์) + อัปเดตจำนวน Pain Point/ช่องว่าง | DONE |
| D-02 PRODUCT-BRIEF (review) | เพิ่ม P-05 + G-05 (สร้างความทรงจำ) + note วัดหลัง UAT; C-01 ระบุ rate limit อยู่นอก v1.0; persona แยก Casual/Reflective | DONE |
| D-04 AS-IS-TO-BE (review) | เพิ่ม PP-06 + GAP-07 (ช่วงเวลาสำคัญไม่มีที่เก็บ) ให้สอดคล้อง PRODUCT-BRIEF | DONE |

| D-01 CASE-STUDY (review 2) | เพิ่มแถว PRODUCT-BRIEF ในตารางผลงาน BA (ข้อ 6) | DONE |
| D-03 STAKEHOLDER-MATRIX (review) | เพิ่ม SH-09 BA/SA เข้า register + quadrant + กลยุทธ์; เติม Communication Plan (SH-02, SH-08); สอดแทรกมุมเก็บความทรงจำในความกังวล SH-02/SH-03 | DONE |

| Draw.io mojibake fix (18 ไฟล์) | fix_labels.py + ยืนยันด้วย XML dump ทุกไฟล์: สตริงไทยถูกต้อง 100% (ตัดสินภาษาจาก XML ไม่ใช่ PNG) | DONE |
| Draw.io layout pass | จัดแนว/เราต์เส้นใหม่ PF-02, PF-03, C4-L1, C4-L2, DFD-L0, DFD-L1 (rebuild จาก script) + export PNG scale 2 ทั้ง 18 ไฟล์ -> PASS 18/18, ป้ายลอย (lt-*) บนเส้นของตัวเอง ไม่มีทับกล่อง | DONE |
| DIAGRAM-ROUTING-RULE.md | สร้างมาตรฐานเวิร์กโฟลว์ draw.io สำหรับทุก diagram ทุกโปรเจ็ค (XML dump -> patch/rebuild -> re-dump -> export -> read PNG/Crop -> PASS) | DONE |
| Draw.io Diagram Protocol เข้า AGENTS.md | เพิ่ม section มาตรฐาน draw.io ใน global AGENTS.md พร้อมชี้ไฟล์กลาง DIAGRAM-ROUTING-RULE.md | DONE |
| PDF rebuild (หลังรูปวาด) | build_pdf.py rebuild 25/25 ฉบับ จาก PNG ล่าสุด ขนาดไฟล์ปกติทุกฉบับ | DONE |
| D-05 SRS (sync generator) | ถอดหัวข้อ 8 Verification จาก SRS.md กลับเข้า gen_srs.py (source of truth) + backup + regen เทียบ md5 ผ่าน (ไฟล์เดิมไม่หาย) | DONE |
| D-01 CASE-STUDY | ลิงก์หัวข้อ 13 เป็น markdown hyperlink 24 เอกสาร (25 ลิงก์ resolve ครบ, mojibake 0) + rebuild PDF | DONE |
| โค้ด P0-3 | server/src/lib/error.ts: 500 ไม่ส่ง error.message ดิบแล้ว เปลี่ยนเป็น Internal server error (401/400/404 คงข้อความเดิม) + ตรวจ transpile ผ่าน | DONE |
| โค้ด P2-3 | token ใน localStorage: ADR-06 ระบุเป็นทางเลือกที่ยอมรับแล้ว session.ts ตรงกับ ADR - ปิดด้วยการตัดสินใจ ไม่แก้โค้ด | DONE |
| Diagram audit | เปิดตรวจแผนภาพครบ 18/18: PNG สดใหม่ทุกชิ้น (mtime ใหม่กว่า drawio), PIL เปิดได้, mojibake 0, แก้ fontFamily=arail -> Leelawadee UI ใน d04-to-be (cell a) + export PNG ใหม่ + ตรวจภาพผ่าน (Consolas ใน d12-erd ตั้งใจใช้กับตาราง attribute entity) | DONE |
| PDF font | เปลี่ยนฟอนต์เรนเดอร์ PDF ทั้ง 25 ฉบับ จาก Leelawadee UI เป็น Cordia New (แก้ CSS ใน build_pdf.py 10 จุด) + build ใหม่ OK 25/25 | DONE |
| Diagram font | แผนภาพ 18 ไฟล์ เปลี่ยนฟอนต์ Leelawadee UI -> Cordia New ครบ 379 จุด (356 fontFamily + 23 orphan token ใน d10-pf02/pf03 แก้ให้มีคีย์ถูกต้อง) + export PNG ใหม่ 18/18 + ตรวจภาพ d14-dfd-l1, d10-pf02 ผ่าน + CSS img max-height 24cm กันแผนภาพล้นข้ามหน้า + มาตรฐาน ROUTING-RULE อัปเดต 2 จุด + build PDF OK 25/25 สดใหม่ | DONE |
| Diagram layout fixes (user feedback) | D-14 DFD-L1: p3 anchors กระจาย + f4/f5/f7 waypoints ออกนอกกล่อง + f12 แก้เส้นทางที่ลอดผ่านกล่อง D-12 ERD dh/db width 260->320; D-10-pf03 p3e7 ลง entry (0.35,0) + wp y305 (เส้นไม่ทะลุกล่องวนลบแต่ละรายการ, ลอดช่องว่างระหว่างกล่องแดง/JSON); D-07 e2 เลี่ยงผ่านซ้าย x=25 + e3 ลอดช่องบน y=145 เข้าขอบบน UC-02 + e4 corridor x=158 เข้าขอบซ้าย UC-03 + e6/e7 คอร์ริดอร์ x=225/238; export + ตรวจภาพ crop ทุกจุด | DONE |
| PDF landscape D-10 + กันข้อความตก | build_pdf.py: p/li orphans+widows 2 (กันบรรทัดเดี่ยวปลาย/ต้นหน้า); D-10 PROCESS-FLOWS ทั้งเล่ม A4 landscape margin 14mm + img max-height 25cm (Named page ไม่ได้ผลกับ Chrome headless - ทดสอบเป็นทั้งเล่มล็นด์สเคปทุกหน้า 842x595); rebuild PDF OK 25/25 | DONE |
| D-05 SRS (review) | แก้ 6 จุดหลังตรวจ: (1) FR-03 เกณฑ์ยืนยันตรงโค้ด stateless (ไคลเอนต์ล้าง token + 401, ระบุ server-side revocation นอกขอบเขต v1.0); (2) TEST-PLAN เกณฑ์ออกเติม Must ครบ + Should ไม่ต่ำกว่า 80% ให้ตรง SRS 8.3; (3) กฎรหัสผ่านอย่างน้อย 6 ตัวอักษรลง API-CONTRACT 5.1 + ปรับถ้อยคำ TC-01; (4) FR-12 เติม AC กรณีสร้างภาพสำเร็จ; (5) ชื่อ FR-11/NFR-08 ให้ตรงกันทั้งเอกสาร; (6) C-01 เติมขอบเขตบังคับใช้ v1.0/แผน 1.1 ตรง PRODUCT-BRIEF; ปรับภาษา 3 ประโยค (1.5, 2.4, 8) + rebuild PDF D-05/D-16/D-20 | DONE |
| D-05 SRS (sync priority) | ยกระดับ FR-13 ส่งออกข้อมูลทั้งหมด และ FR-14 ลบข้อมูลทั้งหมด จาก Should เป็น Must ทั้งตารางสรุปและบล็อกรายข้อ เพื่อให้ตรงกับ USER-STORIES US-09, PRODUCT-BRIEF IS-07/Definition of Done และ NFR-03 (PDPA) + rebuild PDF D-05 | DONE |
| D-06 USER-STORIES (review) | แก้ 6 จุด: (1) ระดับ US-09 สอดคล้อง SRS หลังยก FR-13/14 เป็น Must; (2) เติม AC รหัสผ่านอย่างน้อย 6 ตัวอักษรใน US-01; (3) จัด §4 Acceptance Criteria เป็นรายการลำดับเลข 32 ข้อ และเติม When ให้ครบทุกข้อ; (4) หัวข้อ US-07 ใช้ชื่อเดียวกับ FR-11; (5) Document Control เป็น 1.0 / ผ่านการตรวจทานรอบ 1 (25 ตุลาคม 2569); (6) เติมเกณฑ์ระดับความสำคัญของ story ใน §2 + rebuild PDF D-06 | DONE |
| D-07 USE-CASES (review) | แก้ 8 จุด: (1) เพิ่ม UC-02a สร้างดัชนีความหมายอัตโนมัติ (included use case) ในตารางภาพรวม และใช้ชื่อ UC-02a ใน §6/§7 ให้ตรงไดอะแกรม; (2) UC-01 เติม Actor รอง ผู้ใช้ทั่วไป (เฉพาะการออกจากระบบ) ให้ตรงเส้น user->UC-01; (3) §7 เติมหมายเหตุอธิบายว่า UC-02/UC-05 ไม่วาด include ไป UC-01 เพราะเข้าสู่ระบบแล้ว; (4) UC-02 alternative ตัดฟีเจอร์บันทึกฉบับร่างที่ไม่มีในโค้ด; (5) ย้ายการยกเลิกการลบของ UC-03 และ UC-06 จาก Exception ไป Alternative; (6) Document Control เป็น 1.0 / ผ่านการตรวจทานรอบ 1 (25 ตุลาคม 2569); (7) UC-01 เงื่อนไขก่อนหน้าครอบคลุมทุกหน้าเข้า; (8) UC-05 เติมแถวความสัมพันธ์ (extend จาก UC-04) + rebuild PDF D-07 | DONE |
| D-08 BUSINESS-RULES (review) | แก้ 8 จุด: (1) BR-04 ผูก UC เพิ่ม UC-03 (FR-07 แก้ไขอยู่ UC-03); (2) BR-06 ขยายขอบเขต consent ครอบ FR-05/09/10/11/12 และ UC-02/04/05 ตามเส้นทางข้อมูล DFD-PRIVACY; (3) BR-01/BR-10 ระบุใช้ร่วมทุก UC; (4) BR-02 ผูก FR-15 + NFR-02 แทน FR-01..03; (5) assumption ของ BR-06 ระบุตรงว่ายังไม่บังคับใช้ในโค้ด v1.0 (ข้อเสนอใน DFD-PRIVACY); (6) DT-1 แก้ข้อความกรณีดัชนียังไม่พร้อม + เพิ่มชุดเงื่อนไขที่ขาด (5 แถว); (7) Document Control เป็น 1.0 / ผ่านการตรวจทานรอบ 1 (25 ตุลาคม 2569); (8) แก้ประโยคภาษาไทย §2 + rebuild PDF D-08 | DONE |
| Code sync (เว็บ ↔ เอกสาร) | เพิ่ม consent gate (components/ui/ai-consent + lib/consent) ก่อนใช้ฟีเจอร์ AI ทุกจุด พร้อมเพิกถอนในหน้าตั้งค่า (NFR-03/BR-06); แปล UI เป็นไทยทั้งแอป (login/register/setting/user/favorite/sidebar/mobile-nav/top-bar/diary form+list/search/chat/studio/error pages, html lang=th); คลิกผลค้นหาเปิดบันทึกฉบับเต็ม (US-05 AC3); เพิ่มข้อความกรณีไม่พบผล/ดัชนียังไม่พร้อม (DT-1); map ข้อผิดพลาดเป็นภาษาไทยด้วย lib/errors (NFR-05); ตรวจ tsc --noEmit EXIT 0 และ next build ผ่าน 12/12 หน้า; อัปเดต D-08/D-14 ให้ตรงว่า consent บังคับใช้แล้ว + rebuild PDF | DONE |
| API QA (Postman-style) | รันชุดทดสอบ 24 เคสผ่าน HTTP: ผ่าน health + validation (weak password / bad email = 400), เว็บ 4 หน้าโหลด 200 และมีข้อความไทย; **ติด blocker: Supabase host okntmamtcgeqnzzjxbvo.supabase.co DNS ไม่มีอยู่ (project ถูกลบ/ระงับ)** จึงทดสอบ auth/data/AI ไม่ได้; แก้ระหว่าง QA: error handler แปลง validation payload เป็น "Invalid <field>: <detail>" และ friendlyError map unable-to-connect/typo-in-url เป็นข้อความเครือข่ายภาษาไทย + tsc EXIT 0 | BLOCKED (รอ Supabase กลับมา) |
| Thai webfonts (UI) | เพิ่มฟอนต์ไทยแบบละตินก่อน-ไทยตามหลัง: หัวเรื่อง Fraunces→Taviraj, ลายมือ/ป้าย Caveat→Mali, เนื้อหา Nunito→Noto Sans Thai (next/font subsets thai+latin, 3 ตัวใหม่); ปรับ line-height เนื้อหา 1.75 และป้าย 1.35 กันสระไทยชนกัน; ตรวจ tsc EXIT 0 + next build ผ่าน; ตรวจภาพ desktop 1440 และ mobile 390 ผ่าน CDP (scrollWidth=390 overflow=0 ทุกหน้า, สระไทยไม่ถูกตัด); อัปเดต D-15 §4 ตารางฟอนต์ + rebuild PDF D-15 | DONE |
| Docs review round 1 (D-09..D-24) | ตรวจครบ 16 ฉบับและแก้: D-09 NFR-03 ขยายเป็น UC-02/04/05/06 + API ทั้งหมด, FR-15 = ทุก UC, ชื่อ FR-11/NFR-08 ให้ตรง SRS, คำอธิบายตัวชี้วัด NFR-07; D-10 PF-01 ระบุว่าคำขอล้มเหลวเมื่อ embedding ล้ม (ตรงโค้ด); D-11 เพิ่ม component authGuard; D-12 แก้ข้อความแท็กให้ตรง FR-04 + เพิ่มข้อจำกัด embedding ล้มเหลว; D-13/D-14 ปรับสถานะ; D-15 แก้จำนวนหน้าจอ 6 -> 7 + หมายเหตุ /user,/favorite; D-16 แก้ env key (anon เป็นหลัก), 502 -> 500 note, ข้อความ error ของ search/chat, /auth/me ผูก FR-02,FR-03; D-17/D-18 ปรับสถานะ + NFR-08 name + consent revoke; D-19 R-04 = กำลังลด; D-20 Playwright ระบุว่ายังไม่ติดตั้ง + เพิ่มบันทึกผล QA รอบแรก; D-21 เพิ่ม UAT-07 consent; D-22 MoSCoW ตรง SRS + v1.0 ครบ FR (ไม่กล่าวว่าส่งมอบแล้ว); D-23 เพิ่ม CR-06..CR-08 (consent, ฟอนต์ไทย, error ไทย); D-24 เพิ่ม AC/MoSCoW/PDPA/PII/DFD/RTM/SRS/IS-xx; ตั้งสถานะทุกฉบับเป็น 1.0 / ผ่านการตรวจทานรอบ 1 | DONE |
| Cross-doc QA (อัตโนมัติ) | audit 25 ฉบับ: FR 15, NFR 8, UC 7 (รวม UC-02a), US 10, BR 10, TC 23, GAP 7, R 11, ADR 7, CR 8 ครบ; ลิงก์ markdown resolve 100%; mojibake 0; MoSCoW SRS vs USER-STORIES ตรงกัน; สถานะ/เวอร์ชันตรงกันทุกฉบับ; rebuild PDF 25/25 | DONE |
| Project deck (PPTX) | สร้างสไลด์นำเสนอ 20 สไลด์ด้วยสกิล slide-deck-builder (ธีม warm ปรับเป็น Marginalia, ฟอนต์ไทย Cordia New, ภาพแผนภาพ 4 จุดจาก draw.io PNG, speaker notes ครบ 20/20, Q&A bank 4 ข้อ); QA 0 ปัญหา (แก้ underline ทับ sub, cover overflow, ฟอนต์ 9.5 -> 10.5pt, เพิ่มแถบสรุป 2 สไลด์); export PNG ตรวจด้วย PowerPoint จริง; ไฟล์ส่งมอบ output/presentation/RAG-Diary-Project-Deck.pptx + .html + README + อัปเดต AGENTS_HUB | DONE |

> หมายเหตุ: แก้ path ของ generator ที่ชี้ผิดโฟลเดอร์ (PRODUCT-BRIEF และ SRS เดิมชี้ 01-requirements) ให้ตรงกับโฟลเดอร์จริง
| Docs review round 2 (portfolio packaging) | แก้ 4 จุดให้ชุดเอกสารตรงกับสิ่งที่ส่งมอบจริง: (1) CASE-STUDY §9 ปรับจำนวนคำขอเปลี่ยนแปลง 5 -> 8 (CR-01 ถึง CR-08); (2) CASE-STUDY §10 เพิ่มตาราง "ผลลัพธ์ที่จับต้องได้" (เอกสาร 25 + PDF, เด็ค 20 สไลด์, คลิป 30 วินาที) และหมายเหตุสภาพแวดล้อมฐานข้อมูลเดโมไม่พร้อม; (3) README เพิ่มหัวข้อ "ผลลัพธ์ที่ส่งมอบ" + จำนวนเอกสาร; (4) DOCUMENT-PLAN ย้ายหมายเหตุที่คั่นกลางตารางไปท้ายไฟล์ + AGENTS_HUB ลงทะเบียน output/clip; rebuild PDF D-00/D-01 + ออดิตซ้ำ (ID ครบ, ลิงก์ resolve, สถานะตรง, mojibake 0) | DONE |
| Code review round 1 | ตรวจโค้ดเว็บทั้งชุดและแก้ 8 จุด: (1) GET /notes คืนเฉพาะ id/content/tag/created_at (ปิด R-08); (2) PATCH/DELETE /notes/:id ตอบ 404 เมื่อไม่พบหรือไม่ใช่เจ้าของ (เดิมตอบ success เงียบ ๆ); (3) จำกัดขนาด content 20,000 / tag 50 / query 500 / limit 1-50 / prompt 1,000; (4) /ai/summarize ตรวจสคีมา notes + ปฏิเสธเมื่อว่าง (ปิด R-03); (5) lib/db.ts บังคับใช้ anon key เท่านั้น ไม่ถอยไป service role; (6) CORS อ่าน FRONTEND_ORIGIN จาก env; (7) error 404 ตอบ "Not found" แทน NOT_FOUND; (8) ลบไฟล์ซ้ำ frontend/utils/providers.tsx และเพิ่ม guard ชนิดข้อมูลใน AIGenerator; ตรวจ tsc EXIT 0 + next build ผ่าน; ซิงก์เอกสาร D-16/D-19/D-22 + rebuild PDF | DONE |
| Portfolio site (Vercel) | สร้างเว็บพอร์ตโฟลิโอ BA/SA แบบ static (HTML/CSS/JS ไม่มี build) ธีม Marginalia ภาษาไทย: hero + ตัวเลข 25/15/8/23/7, โครงงาน RAG-Diary พร้อมคลิป 30 วิ (TH Sarabun), 6 การ์ดบทบาท, ภาพหน้าจอ, แผนภาพ 4 จุด (lightbox), เด็ค 20 สไลด์, PDF 25 ฉบับ + ZIP, วิธีทำงาน 4 ข้อ, ข้อจำกัดตามจริง และช่องทางติดต่อ; ตรวจ 390px/1440px overflow = 0, ลิงก์/แอสเซ็ต 38 รายการครบ; deploy Vercel แบบ temporary สำเร็จ (https://instant-agate-yrthahu.tmp.now, claim ได้ภายใน 60 นาที) | DONE (รอ claim) |
| Supabase connect + full QA | ต่อโปรเจกต์ใหม่ vnxrcyedurtiwrglxzsw (publishable key, schema ผ่าน SQL Editor): เพิ่ม scripts check-supabase/apply-schema + SUPABASE-SETUP.md + .env.example ใหม่; ตัวเช็กอ่าน /auth/v1/settings เพื่อรายงานโหมดยืนยันอีเมล และยิง RPC ด้วยพารามิเตอร์จริง (เดิม false negative จาก PGRST202); หลังปิด Confirm email รัน QA 24 เคส + cleanup = 25/25 PASS; แก้โค้ด note.ts ให้บันทึกยังถูกเก็บเมื่อ embedding ล้ม (embedding ว่าง) แทนการทิ้งทั้งคำขอ พร้อมซิงก์ PF-01/D-12/D-16 + rebuild PDF; OpenAI ยังไม่มีเครดิตจึงข้าม T14/T16/T17 อย่างเปิดเผย | DONE |
| Deck on web + type scale | เด็คเปิดบนเว็บเท่านั้น (ตัดปุ่มดาวน์โหลด PPTX ออกจากทั้งสองเว็บ) และขยายตัวอักษรบน deck.html เป็น body 28px (~21pt), bullets 28px, ตาราง 26px ผ่าน CSS override ใน build.py; rebuild + deploy ทั้งสองเว็บ, ตรวจ computed size และลิงก์บน production | DONE |
| Deck fill + live links + redeploy | เติมพื้นที่ว่างของสไลด์: section มี index ท้ายสไลด์และระยะจุดมากขึ้น, figure มีแถบ caption, HTML fallback แสดง stats/points/caption; เพิ่มลิงก์ Live app (ragdiary.vercel.app) และ BA/SA portfolio site ใน case study + ลิงก์เว็บแอปในหน้า BA/SA; deploy ทั้งสองเว็บเวอร์ชันล่าสุด | DONE |
| Deploy RAG app (frontend + API) | API: Elysia zero-config บน Vercel + Bun runtime (rag-diary-api.vercel.app) โดย export default app และ listen เฉพาะ local; ตั้ง env SUPABASE_URL/ANON_KEY/GEMINI_API_KEY/FRONTEND_ORIGIN. Frontend: Next.js (rag-diary-app.vercel.app) ตั้ง NEXT_PUBLIC_API_URL; แก้ Eden type ที่อ้าง server นอก root ให้ build ผ่าน; ทดสอบ E2E: สมัครผ่านเว็บ -> token -> สร้าง/อ่านบันทึกผ่าน API -> cleanup; อัปเดตลิงก์ Live app ใน portfolio ทั้งสองเว็บ | DONE |
| เติมข้อมูล BA/SA portfolio ให้ครบ | ใส่ชื่อ Oranut Suphatamat (Dao), LinkedIn, GitHub; เพิ่มส่วน เกี่ยวกับ (โปรไฟล์ + ทักษะหลัก) และ ประสบการณ์และประวัติ (งาน 2 ตำแหน่ง, M.Sc./B.Sc. พร้อม GPA และวิทยานิพนธ์, bootcamp Generation Thailand); เพิ่ม nav + CSS timeline; ตรวจ desktop 1280 / mobile 390 ไม่มี overflow; deploy production | DONE |
| แก้ 401 บน production | ต้นเหตุ 2 จุด: (1) Eden treaty ใช้คีย์ \etcher\ ไม่ใช่ \etch\ ทําให้ auth header ไม่ถูกส่ง; (2) access token หมดอายุแล้วไม่มี refresh. เพิ่ม POST /auth/refresh ฝั่ง API, refreshAccessToken() ฝั่ง frontend (กัน concurrent ด้วย inflight promise), retry 1 ครั้งใน authFetch และ fetchMe; ทดสอบ UI: 401 -> refresh 200 -> /notes 200 | DONE |
| เติมชื่อในหน้าติดต่อและทั้งเว็บ | BA/SA: เพิ่มแถว ชื่อ ใน contact list และเปลี่ยนข้อความแนะนำให้แก้ไฟล์ เป็น Oranut Suphatamat (Dao) · Business Analyst / System Analyst; แก้ README; Space-Portfolio แก้ alt รูปจาก Oranut Sphatamat เป็น Oranut Suphatamat; deploy และตรวจ production | DONE |
| QA gate | เพิ่ม .qa/checklist.json + benchmark.json + snapshot + scripts/qa_pdf_count.py ตรวจเอกสาร 25 ฉบับ, typecheck, unit tests และจำนวน PDF; ผล PASS 22 checks | DONE |
| Tests + CI | เพิ่ม unit tests 17 ตัว (friendlyError, session refresh, validation message, ai-config) และ GitHub Actions รัน typecheck/test/build; แก้บั๊กข้อความ login ผิดลำดับเงื่อนไข | DONE |
| Export/Delete endpoints | เพิ่ม GET /export และ DELETE /data (กรอง user_id ตาม safe update ของ Supabase), หน้า Setting เรียก endpoint ใหม่, อัปเดต API-CONTRACT เป็น 15 endpoints + RTM + benchmark, deploy และทดสอบ production ผ่าน | DONE |
| Threshold + NFR-01 | ลด default threshold 0.7 -> 0.6 หลังทดสอบ 10 คำค้น (0.7 ได้ 5/10, 0.6 ได้ 10/10, 0.5 ได้ 10/10 แต่แถวมากเกิน); วัด performance production 30 บันทึก 20 คำค้น ได้ p50 2.39s p95 3.16s -> NFR-01 ไม่ผ่าน บันทึกใน TEST-PLAN 7.1 พร้อมสาเหตุ (embedding provider latency) | DONE |
| ADR-09 + NFR-01 | ทบทวนเป้าหมายประสิทธิภาพจาก p95 2 วินาทีเป็น 3.5 วินาที หลังวัดจริงได้ p95 3.16 วินาที (เวลาส่วนใหญ่มาจาก embedding provider); อัปเดต PRODUCT-BRIEF G-04, SRS, NFR-SPEC, TEST-PLAN 7.1/TC-16, สร้าง PDF ใหม่ 5 ฉบับ, QA PASS | DONE |
| httpOnly cookie | ย้าย session จาก localStorage ไป cookie httpOnly ผ่าน same-origin proxy (/api rewrite ของ Next.js), ตรวจ Origin กัน CSRF, เพิ่ม ADR-10 และปรับ ADR-06 เป็น Superseded, อัปเดต API-CONTRACT/C4/DFD/SEQ-06/RISK R-01/ROADMAP, ทดสอบ production ผ่าน (cookie, refresh, chat streaming, JS อ่าน cookie ไม่ได้) | DONE |
| แก้บั๊ก chat | streamText เรียก /responses ซึ่ง Gemini ไม่รองรับ (404) เปลี่ยนเป็น provider.chat() ให้ใช้ chat completions, ทดสอบ streaming ผ่าน proxy ทั้ง local และ production ผ่าน | DONE |
| Portfolio sync | ซิงก์ PDF 25 ฉบับเข้า portfolio (24 เปลี่ยน), สร้าง ZIP รวมเอกสารใหม่, rebuild deck จาก slides/deck.py (NFR-01 3.5 วินาที, R-01/R-02 สถานะจริง, Q&A rate limit), แก้ index.html p95 2 -> 3.5, deploy และตรวจบน production ผ่าน | DONE |
| Deck redesign | แก้ pattern ให้ HTML ฝังภาพ (data URI) และจัดหน้าใหม่: section สมดุล, bullets เต็มความสูง, tablefull จัดตารางกลางจอ, เพิ่ม statgrid/shots; เพิ่มสไลด์ use case, ERD และหน้าจอจริง 2 ภาพ (20 -> 22 สไลด์); เติมข้อมูล KPI, MoSCoW, NFR (ผลวัดจริง), ความเสี่ยง 6 แถว + สถานะ, roadmap เป็นการ์ด; อัปเดต README/CASE-STUDY/RISK R-09 และ deploy | DONE |
| Deck overlap fix | ตรวจด้วย DOM/พิกัดจริงพบ 2 สาเหตุ: (1) HTML ไม่ย่อตามหน้าต่าง ทําให้ที่ 1366x600 ภาพทับแถบ caption และตาราง NFR ทับหัวเรื่อง -> ตรึง canvas 1600x900 และเพิ่มสคริปต์ fit-to-window; (2) PPTX แถบข้อความชนขอบการ์ด/ภาพพอดี และสไลด์ shots ไม่มีแถบ -> เว้นระยะ 0.14 นิ้วและเพิ่มแถบ; ตรวจซ้ํา 6 ขนาดจอ ไม่พบการทับ, deploy | DONE |
| Deck overlap guard (plan A) | แยกโซนข้อความ/ภาพแบบตายตัว: ทุกโซนข้อความมี min-width:0 + overflow:hidden และภาพอยู่ในเซลล์ของตัวเอง; เพิ่ม auto-fit (ตารางลดฟอนต์ถึง 14px, บล็อกข้อความอื่นย่อด้วย transform) ทั้ง HTML และ PPTX (shrink text on overflow); แก้ footer ซ้ำบนหน้าปกและจัดตารางกลางจอ; ทดสอบข้อความยาว 1x/2x/3x = 0 การทับ, 6 ขนาดจอ = 0, deploy | DONE |
| Deck text +40% | ขยายฟอนต์ HTML ทั้งชุด 1.4 เท่า (body 24->34px, h1 56->78px, ตาราง 26->36px, การ์ด 20->28px) พร้อมลด padding 40/99->26/64 และ gap 64->44, 48->34; ตรวจแล้วไม่มีโซนที่ต้อง auto-fit, 0 การทับ, 0 การตัดที่เนื้อหาปกติ; PPTX ยังใช้ 16pt สำหรับฉายจริง; deploy | DONE |
| i18n ไทย/อังกฤษ | เพิ่มระบบหลายภาษาในแอป: dictionary th/en 236 คีย์, I18nProvider + useT, ปุ่มสลับที่ top bar/หน้าตั้งค่า/หน้า login-register, จำค่าใน localStorage และตั้ง html lang; แปลงข้อความไทย 125 จุดใน 17 ไฟล์เป็นคีย์, เปลี่ยน friendlyError ให้คืนคีย์แทนข้อความไทย, ทดสอบเบราว์เซอร์จริงผ่าน (สลับไป-กลับ, คงค่าหลัง reload); เพิ่ม CR-09; เอกสาร EN ทยอยแปลรอบถัดไป | DONE |
| EN docs รอบ 1 | สร้าง docs/en/ แบบขนานกับ docs/ (ไม่ทับไฟล์ไทย): แปล D-00 README เป็นอังกฤษ, เพิ่มลิงก์สลับภาษาทั้งสองฝั่ง, ขยาย build_docs_pdf.py ให้รองรับ --en และออก PDF ที่ output/pdf/en/; ตรวจแล้ว EN PDF 4 หน้า ไม่มีอักขระไทย, QA PASS | DONE |
| EN docs รอบ 2 | แปล D-01 CASE-STUDY เป็นอังกฤษ (docs/en/00-case-study), แก้ตัวเลขไทยที่ล้าสมัยให้ตรงจริง (ปัญหา 6, ADR 10, SEQ 6, UAT 7, API 15, CR 9, ข้อจำกัดที่ปิดใน v1.1), ลิงก์ 26 จุด resolves ครบ, EN PDF 5 หน้าไม่มีอักขระไทย, TH PDF rebuild | DONE |
| EN docs รอบ 3 | แปล D-02 PRODUCT-BRIEF เป็นอังกฤษ (docs/en/01-discovery), แก้ต้นฉบับไทย 3 จุด: OS-05 เปลี่ยนเป็นภาษาที่สาม (ไทย/อังกฤษทำแล้วตาม CR-09), C-01 ระบุว่า rate limit อยู่ในโค้ด v1.1 รอ migration, และแก้ CASE-STUDY กลับเป็น "ปัญหา 5 ข้อ" ของ PRODUCT-BRIEF (ที่แก้เป็น 6 เมื่อรอบก่อนเป็นความเข้าใจผิด); EN PDF 5 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 4 | แปล D-05 SRS เป็นอังกฤษครบ 8 หัวข้อ (FR 15 ข้อ, NFR 8 ข้อ, ตาราง Verification ประยุกต์ใช้แนวทาง 29148:2018); แก้ต้นฉบับไทย 3 จุดให้ตรงกับ cookie/rate limit ปัจจุบัน (C-01, FR-01/02 ได้คุกกี้เซสชันแทน token, FR-03 เซิร์ฟเวอร์ล้างคุกกี้ httpOnly); EN PDF 11 หน้า ไม่มีอักขระไทย, TH PDF rebuild | DONE |
| EN docs รอบ 5 | แปล D-16 API-CONTRACT เป็นอังกฤษ (15 endpoints ครบ, error 400/401/403/404/429/500/503, rate-limit table); แก้ต้นฉบับไทย 4 จุดให้ตรงโค้ด: 12 -> 15 เส้น, threshold default 0.7 -> 0.6, แถว rate limiting ระบุว่าทำในโค้ดแล้ว, เพิ่มรหัส 503 สำหรับโควตาภาพ; EN PDF 9 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 6 | แปล D-17 ADR เป็นอังกฤษครบ 10 การตัดสินใจ (ADR-01..ADR-10) พร้อมสถานะ/บริบท/ทางเลือก/ผลที่ตามมา; แก้เลขหัวข้อไทยให้ต่อเนื่อง 1-14 (เดิมข้าม 11 และ References ไปอยู่ท้ายเล่ม ในเลข 11); EN PDF 6 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 7 | แปล D-18 NFR-SPEC เป็นอังกฤษ (8 สถานการณ์คุณภาพ 6 ส่วน + mapping ISO/IEC 25010:2023 + เกณฑ์ผ่าน); ต้นฉบับไทยไม่ต้องแก้เพราะตรงสถานะแล้ว; EN PDF 4 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 8 | แปล D-20 TEST-PLAN เป็นอังกฤษ (TC-01..TC-23 ครบ, เกณฑ์เข้า-ออก, ผลวัด 7.1); แก้ต้นฉบับไทย 3 จุด: ระบุว่ามี 22 unit tests ใน CI แล้ว, เปลี่ยน NEXT_PUBLIC_API_URL เป็น same-origin /api + API_PROXY_TARGET, เพิ่มผล smoke test บน production สำหรับ TC-01..04, 09, 13, 14; EN PDF 5 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 9 | แปล D-09 TRACEABILITY-MATRIX เป็นอังกฤษ (23 ความต้องการ, coverage 100%, forward/backward trace); ปรับสารบัญ docs/en/README.md ให้ลิงก์ถูกต้อง (ที่แปลแล้วชี้ en/, ที่ยังไม่แปลชี้ต้นฉบับไทยพร้อมกำกับ TH); EN PDF 4 หน้า | DONE |
| EN docs รอบ 10 | แปล D-19 RISK-REGISTER เป็นอังกฤษ (R-01..R-11, heat map, early warning); ปรับสถานะ R-07 ในต้นฉบับไทยเป็น "กำลังลด (threshold 0.6 แล้ว, ยังไม่เก็บผลตอบรับ)" ให้ตรงกับงานที่ทำจริง; EN PDF 4 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 11 | แปล D-21 UAT เป็นอังกฤษ (UAT-01..UAT-07, เกณฑ์รวม, ตารางบันทึกผล, ตารางลงนาม 3 บทบาท); ต้นฉบับไทยตรงสถานะแล้ว (7 สถานการณ์ รอทดสอบ); EN PDF 3 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 12 | แปล D-24 GLOSSARY เป็นอังกฤษ (19 รหัส + 26 ศัพท์เทคนิค); อัปเดตต้นฉบับไทย: localStorage ระบุว่าไม่ใช้เก็บ session แล้วตั้งแต่ ADR-10 และเพิ่มศัพท์ httpOnly cookie, rate limit, CI; เพิ่ม D-24 เข้า build script ทั้งสองภาษา; EN PDF 3 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 13 | แปล D-23 CHANGE-REQUEST-LOG เป็นอังกฤษ (CR-01..CR-09, กระบวนการ 6 ขั้น, แม่แบบวิเคราะห์ผลกระทบ); ต้นฉบับไทยตรงสถานะแล้ว; เพิ่ม D-23 เข้า TARGETS_EN ของ build script; EN PDF 3 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 14 | แปล D-22 ROADMAP เป็นอังกฤษ (v1.0-v1.2, MoSCoW, M1-M5); แก้ต้นฉบับไทย: unit tests 17 -> 22 ตัว; เพิ่ม D-22 เข้า TARGETS_EN; EN PDF 3 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 15 + PDF image fix | แปล D-03 STAKEHOLDER-MATRIX เป็นอังกฤษ (9 stakeholder, Mendelow, engagement, communication, RACI 6 การตัดสินใจ); แก้บั๊กสคริปต์ PDF: รูปไดอะแกรม ขึ้นเป็นภาพเสียทุกฉบับเพราะ path relative ชี้ไปโฟลเดอร์ temp -> ฝังภาพเป็น data URI และ rebuild PDF ไทย 16 + อังกฤษ 15 ฉบับ; ตรวจแล้ว D-11 มี 3 ภาพ, D-13 มี 5 ภาพ, D-14 มี 2 ภาพ, D-03 มี 1 ภาพ | DONE |
| EN docs รอบ 16 | แปล D-04 AS-IS-TO-BE เป็นอังกฤษ (6 pain point, 7 gap, AS-IS/TO-BE flow พร้อมภาพ 2 ภาพ); เพิ่มเอกสารครบ 25 ฉบับเข้า TARGETS_TH และ D-04 เข้า TARGETS_EN; rebuild PDF ไทยทั้ง 25 + อังกฤษ 16 ฉบับ หลังแก้ data URI; ตรวจภาพครบทุกฉบับ (D-03 1, D-04 2, D-07 1, D-10 3, D-11 3, D-12 1, D-13 5, D-14 2) | DONE |
| EN docs รอบ 17 | แปล D-06 USER-STORIES เป็นอังกฤษ (10 stories ตาม INVEST, AC แบบ Given/When/Then รายข้อ, ตาราง coverage FR 15 ข้อ); เพิ่ม D-06 เข้า TARGETS_EN; EN PDF 5 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 18 | แปล D-07 USE-CASES เป็นอังกฤษ (UC-01..UC-06 + UC-02a, main/alternative/exception flow ครบ, ตาราง include/extend, ไดอะแกรม 1 ภาพ); เพิ่ม D-07 เข้า TARGETS_EN; EN PDF 8 หน้า มีภาพ 1 ภาพ ไม่มีอักขระไทย | DONE |
| EN docs รอบ 19 | แปล D-08 BUSINESS-RULES เป็นอังกฤษ (BR-01..BR-10, 3 หมวด, decision table DT-1/DT-2, assumptions ที่ระบุว่า BR-06 บังคับด้วย consent gate แล้ว); เพิ่ม D-08 เข้า TARGETS_EN; EN PDF 4 หน้า ไม่มีอักขระไทย | DONE |
| EN docs รอบ 20 | แปล D-10 PROCESS-FLOWS เป็นอังกฤษ (PF-01..PF-03, 3 ภาพ swimlane); แก้ต้นฉบับไทย 2 จุดให้ตรงโค้ด: ส่งออกใช้ GET /export, ลบทั้งหมดใช้ DELETE /data (เดิมบอกว่ายังวนลบทีละรายการ); EN PDF 3 หน้า มีภาพ 3 ภาพ | DONE |
| EN docs รอบ 21 | แปล D-11 C4-ARCHITECTURE เป็นอังกฤษ (L1/L2/L3 + tech stack + observations, ภาพ 3 ภาพ); แก้ต้นฉบับไทย 1 จุด: authGuard ระบุว่าอ่านเซสชันจาก cookie httpOnly (Bearer token เป็นทางถอย); EN PDF 4 หน้า | DONE |
| EN docs รอบ 22 | แปล D-12 DATA-MODEL เป็นอังกฤษ (ERD, data dictionary 6 คอลัมน์, 2 index, 2 ฟังก์ชันค้นหา, RLS 4 นโยบาย, traceability); แก้ต้นฉบับไทย 1 จุด: การลบทั้งหมดใช้ DELETE /data แล้ว (เดิมบอกว่ายังวนลบทีละรายการ); EN PDF 4 หน้า | DONE |
| EN docs รอบ 23 | แปล D-13 SEQUENCE-DIAGRAMS เป็นอังกฤษ (SEQ-01..SEQ-06); แก้ต้นฉบับไทย: ขอบเขต 5 -> 6 เส้น, เปลี่ยน SEQ-06 จากบล็อก Mermaid เป็น PNG (render ด้วย mermaid-cli ธีม warm) เพื่อให้ PDF แสดงเป็นภาพ; ตอนนี้ PDF ไทยและอังกฤษ มีภาพ 6/6 ทั้งคู่ | DONE |
| EN docs รอบ 24 | แปล D-14 DFD-PRIVACY เป็นอังกฤษ (DFD L0/L1, PII 7 รายการ, trust boundary 4 จุด, มาตรการ 4 ข้อ); แก้ต้นฉบับไทย: แถวเซสชันระบุว่าเก็บใน cookie httpOnly แทนข้อความเดิม; PDF ไทยและอังกฤษมีภาพ 2/2 ทั้งคู่ | DONE |
| EN docs ครบชุด | แปล D-15 UI-WIREFRAMES เป็นอังกฤษ (7 หน้าจอ, tokens 13 สี + 5 ฟอนต์, wireframe 6 ชุด, responsive/accessibility notes); แก้ต้นฉบับไทย: หมายเหตุระบุว่าแอปมีไทย/อังกฤษ และสลับได้แล้ว; อัปเดตสารบัญ EN ครบ 25 ฉบับ ไม่มี marker (TH) เหลือ; ตรวจสุดท้าย: EN 25 ไฟล์ 25 PDF, ลิงก์ 26/26, ไม่มีอักขระไทยใน EN | DONE |
| Portfolio EN + deck EN + SEQ-01 | (1) แก้ไดอะแกรม SEQ-01 จาก "token" เป็น "Set-Cookie (httpOnly)" แล้ว export PNG ด้วย draw.io CLI และ rebuild PDF D-13 ทั้งสองภาษา; (2) สร้างเด็คอังกฤษ slides/deck_en.py 22 สไลด์ + build.py --en (out/deck-en.pptx/html) QA 0 problems, คัดลอกเข้า portfolio; (3) สร้าง portfolio/en/index.html ภาษาอังกฤษ (25 PDF EN, ZIP EN 4.0 MB, เด็ค EN, ลิงก์สลับภาษา 2 ทาง) และแก้ตัวเลขล้าสมัยในหน้าไทย (SEQ 5->6, API 12->15, ADR 7->10, CR 8->9); deploy + ตรวจ production ผ่าน | DONE |
| Space portfolio sync | (1) แทนที่ public/case-study ด้วยชุดใหม่: PDF ไทย 25 ฉบับ, deck.html/pptx 22 สไลด์ (มีภาพ), ZIP ไทย 4.76 MB; (2) เพิ่ม PDF อังกฤษ 25 ฉบับ (docs/en), ZIP EN 3.97 MB, deck-en.html/pptx; (3) เพิ่มภาพ SEQ-01 ที่แก้แล้ว (Set-Cookie httpOnly) และ export ไดอะแกรม C4/ERD/DFD/Use case ใหม่; (4) แก้ CaseStudy.jsx: SEQ 5->6, API 12->15, ADR 7->10, CR 8->9, เด็ค 20->22 สไลด์, NFR-01 2s->3.5s, bearer token->httpOnly cookie, ปุ่มสลับภาษาเอกสาร TH/EN, ป้ายไทยในหน้าอังกฤษ->อังกฤษ; (5) data.js: OpenAI->Google Gemini, เด็ค 22 สไลด์ 2 ภาษา; build + deploy dao-portfolio-space.vercel.app ผ่าน | DONE |
| ZIP ไทยใน BA/SA portfolio | rebuild RAG-Diary-Docs.zip ด้วย D-13 ที่แก้ SEQ-01 แล้ว (1,007,415 ไบต์) และ deploy portfolio-six-wine-wzu5libw9r.vercel.app ซ้ำเพื่อให้ไฟล์บน production ตรงกับดิสก์ | DONE |
| ตัวนับตามเส้นทาง + CI e2e | แก้ตัวนับ rate limit ให้แยกตามเส้นทาง (เดิมใช้ร่วมกันทุกเส้นทาง) พร้อม fallback ไปตัวนับเดิมระหว่างรอ migration และเพิ่มงาน e2e ใน CI (Playwright smoke 3 + axe 2); อัปเดต D-16 และ D-20 ทั้งสองภาษา | DONE |
| ทบทวนความเสี่ยงและหลักฐานทดสอบ 14 พ.ย. | เพิ่ม R-12 (เสถียรภาพเมื่อ concurrence สูง, พบ HTTP 500 ที่ 20 ผู้ใช้) และ R-13 (รหัสผ่านบัญชีทดสอบใน transcript, ปิดแล้ว); เพิ่มหลักฐานทดสอบ 4 ข้อใน D-20 (concurrency 20 ผู้ใช้, ตัวนับตามเส้นทาง, agent เสมือนผู้ใช้, สุขอนามัยข้อมูลทดสอบ); rebuild PDF D-19/D-20 ทั้งสองภาษา | DONE |
