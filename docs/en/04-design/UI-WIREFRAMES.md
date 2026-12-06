# Wireframes and Screen Design: RAG-Diary

> The main screen layouts, the design principles, the colour and font tokens actually used,
> and notes on responsive behaviour and accessibility.

> Thai version: [UI-WIREFRAMES.md](../../04-design/UI-WIREFRAMES.md)

## 1. Document control

| Item | Detail |
| --- | --- |
| Document | Wireframes and Screen Design |
| Version | 1.1 |
| Prepared | 15 October 2026 |
| Author | Business Analyst / System Analyst (project owner) |
| Status | Reviewed, round 1 (25 October 2026) |
| Last updated | 7 December 2026 (colour, font and line-height values checked against the code) |
| Related documents | USE-CASES, UI design tokens, NFR-SPEC |

## 2. Purpose and scope

This document answers one question: which main screens exist, how is each one divided, and where are the key interactions? It gives the development and test teams a shared picture before the high-fidelity detail.

Scope: seven main screen layouts, design principles, the colour and font tokens, and accessibility notes. Two secondary screens, /user and /favorite, exist in the app but are not drawn: /user repeats account information already covered in settings, and /favorite is not enabled yet.
Out of scope: high-fidelity images (see the running app) and component code.

Note: the labels in the wireframes are in English to keep the layout in a fixed-width font. The real interface ships in Thai and English, switched from the language control in the top bar or settings.

## 3. Design principles

- The Marginalia theme feels like a private notebook, built on paper and ink colours.
- Simplicity in writing comes first, because the main persona wants to write quickly without friction.
- The palette is warm but still has enough contrast for long reading sessions.
- Type is mixed: a serif for headings, a handwriting face for accents, and a readable face for body text.

## 4. Colour and font tokens

| Token | Value | Use |
| --- | --- | --- |
| pa-paper | #fbf6ec | Main paper background |
| pa-page | #fffdf8 | Card and page background |
| pa-ink | #2a2620 | Primary text |
| pa-rule | #e6dcc8 | Dividers and borders |
| pa-margin | #c8553d | Primary accent and notebook margin |
| pa-inkblue | #2f5d8c | Links and informational state |
| pa-sticky | #fbefa5 | Sticky-note callouts |
| pa-highlighter | #fff2a8 | Text highlight |
| pa-kraft | #e7dcc6 | Secondary surface |
| pa-pencil | #6b6357 | Secondary text |
| pa-faint | #9a9184 | Disabled text and placeholders |
| pa-olive | #6b8e5a | Success state |
| pa-amber | #b9822e | Pending or warning state |
| pa-clay | #b4452e | Error state |

| Font | Role |
| --- | --- |
| Fraunces → Taviraj | Headings (Latin uses Fraunces, Thai uses Taviraj) |
| Nunito → Noto Sans Thai | Body text (Thai uses Noto Sans Thai) |
| Mali | Handwriting accents and labels, for both scripts |
| System monospace (Consolas and the OS stack) | Code and numeric data |

The font stack lists Latin first and Thai after, so English text keeps its intended look while Thai text gets a face designed for it. Mali carries Latin as well, so the handwriting accents come from one family; Caveat and Roboto Mono are no longer loaded. Body line height is 1.75 and handwriting labels 1.35, so Thai upper and lower vowels do not collide.

## 5. Screen inventory

| Screen | Route | Use case | Key interactions |
| --- | --- | --- | --- |
| Log in | /login | UC-01 | Enter email and password, sign in, link to register and to recovery |
| Register | /register | UC-01 | Enter email and password, create an account, or be asked to confirm the email |
| Password recovery | /forgot-password, /reset-password | UC-01 | Ask for a link, set a new password, get signed in |
| Write page | /write | UC-02, UC-03 | The composer, with tag and mood, shortcuts and recent entries; this is where login lands |
| Studio and list | /diary | UC-03, UC-05 | Mood summary, image prompt, the mood painting on each entry, edit and delete |
| Search and chat | /search | UC-04 | Search on the left, chat on the right, both behind the consent gate |
| Entry history | /historyBoard | UC-03 | The same list component as /diary |
| Settings | /setting | UC-06 | Export, delete, AI consent, language, log out |
| Public landing | / | – | The marketing page; outside the six wireframes below |

## 6. Wireframes

All six are low-fidelity drafts: grey boxes and dashed placeholders rather than final styling, so the structure and order are readable before any detail.

### 6.1 Log in and register

The recovery screens use the same card: an email field on /forgot-password, then a new password on /reset-password.

![Figure 6.1: Log in and register](../../assets/wireframes/d15-1-login.png)

### 6.2 Write page (/write)

![Figure 6.2: Write page (/write)](../../assets/wireframes/d15-2-write.png)

This is the page login lands on. The composer takes the wide column; the shortcut cards replace the rail on
small screens, and the recent list sits underneath.

### 6.3 Studio and list (/diary)

![Figure 6.3: Studio and list (/diary)](../../assets/wireframes/d15-3-diary.png)

### 6.4 Search and chat (/search)

![Figure 6.4: Search and chat (/search)](../../assets/wireframes/d15-4-search.png)

Both panels sit side by side on one page. The first action in either opens the consent notice.

### 6.5 Entry history (/historyBoard)

![Figure 6.5: Entry history (/historyBoard)](../../assets/wireframes/d15-5-history.png)

### 6.6 Settings (/setting)

![Figure 6.6: Settings (/setting)](../../assets/wireframes/d15-6-settings.png)

## 7. Responsive notes

- The main column is capped at max-w-6xl and widens to max-w-7xl on large screens, to keep reading comfortable.
- The navigation rail collapses on desktop and becomes shortcut cards on mobile.
- The shortcut cards on the write page sit in three columns on mobile and are hidden on large screens, where the rail carries them.
- Long tables and lists scroll inside their own frame, so the page structure is never pushed out of shape.

## 8. Accessibility notes

- Every key interaction works by keyboard, per NFR-04.
- Status messages use an alert region a screen reader can reach.
- The main colour pairs apply the WCAG 2.1 AA contrast guidance; no certification is claimed.
- The delete confirmation separates the destructive button from cancel, and closes with Escape.

## 9. References

| Document | Relationship |
| --- | --- |
| USE-CASES | The origin of the interactions on each screen |
| NFR-SPEC | The accessibility and compatibility requirements |
| TRACEABILITY-MATRIX | How screens map to requirements |
