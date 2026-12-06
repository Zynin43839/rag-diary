# Page-level text pass (7 December 2026)

Every PDF was opened, its text extracted page by page, and compared with the Markdown source.
A block counts as missing when its normalised text does not appear anywhere in the PDF.
The claim scanner (`scripts/qa_doc_claims.py`) separately compares every stated count with
the register that owns it. Both checks are in the gate.

| Document | TH (pages/blocks) | EN (pages/blocks) | Missing blocks | Earlier findings | How this pass was done |
| --- | --- | --- | --- | --- | --- |
| D-00-README | 4p / 111b | 4p / 116b | 0 | 3 | read in chat |
| D-01-CASE-STUDY | 4p / 137b | 5p / 141b | 0 | 3 | read in chat |
| D-02-PRODUCT-BRIEF | 4p / 134b | 6p / 127b | 0 | 4 | read in chat |
| D-03-STAKEHOLDER-MATRIX | 5p / 169b | 7p / 173b | 0 | 3 | automated + earlier full read |
| D-04-AS-IS-TO-BE | 7p / 151b | 8p / 150b | 0 | 7 | automated + earlier full read |
| D-05-SRS | 12p / 236b | 15p / 228b | 0 | 4 | automated + earlier full read |
| D-06-USER-STORIES | 5p / 118b | 7p / 117b | 0 | 9 | automated + earlier full read |
| D-07-USE-CASES | 8p / 223b | 9p / 200b | 0 | 9 | automated + earlier full read |
| D-08-BUSINESS-RULES | 3p / 112b | 4p / 110b | 0 | 8 | automated + earlier full read |
| D-09-TRACEABILITY-MATRIX | 4p / 117b | 4p / 120b | 0 | 8 | automated + earlier full read |
| D-10-PROCESS-FLOWS | 3p / 46b | 4p / 42b | 0 | 8 | automated + earlier full read |
| D-11-C4-ARCHITECTURE | 4p / 126b | 6p / 127b | 0 | 6 | automated + earlier full read |
| D-12-DATA-MODEL | 5p / 170b | 6p / 170b | 0 | 8 | automated + earlier full read |
| D-13-SEQUENCE-DIAGRAMS | 8p / 65b | 8p / 63b | 0 | 6 | automated + earlier full read |
| D-14-DFD-PRIVACY | 6p / 197b | 8p / 189b | 0 | 7 | automated + earlier full read |
| D-15-UI-WIREFRAMES | 9p / 100b | 8p / 98b | 0 | 10 | automated + earlier full read |
| D-16-API-CONTRACT | 12p / 317b | 13p / 325b | 0 | 11 | automated + earlier full read |
| D-17-ADR | 7p / 128b | 9p / 126b | 0 | 7 | automated + earlier full read |
| D-18-NFR-SPEC | 5p / 196b | 6p / 167b | 0 | 8 | automated + earlier full read |
| D-19-RISK-REGISTER | 4p / 119b | 4p / 115b | 0 | 8 | automated + earlier full read |
| D-20-TEST-PLAN | 5p / 183b | 7p / 176b | 0 | 6 | automated + earlier full read |
| D-21-UAT | 3p / 68b | 3p / 72b | 0 | 5 | automated + earlier full read |
| D-22-ROADMAP | 4p / 101b | 4p / 99b | 0 | 7 | automated + earlier full read |
| D-23-CHANGE-REQUEST-LOG | 4p / 115b | 4p / 129b | 0 | 4 | automated + earlier full read |
| D-24-GLOSSARY | 3p / 138b | 4p / 132b | 0 | 4 | automated + earlier full read |

**Result.** 25 documents, 50 PDFs, 0 missing blocks, 0 replacement characters,
0 stale counts, 0 undefined references, 0 broken links, 0 layout problems. D-00, D-01 and D-02 were also read line by line in chat;
the other 22 carry the automated page check plus the full read recorded in DOC-REVIEW.