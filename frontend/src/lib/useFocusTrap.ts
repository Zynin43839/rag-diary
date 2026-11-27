'use client'

import { useEffect, type RefObject } from 'react'

/**
 * Keep keyboard focus inside an open dialog, and give it back when the dialog closes.
 *
 * The three dialogs in this app are hand-built (no Radix), so the behaviour has to be
 * explicit: Tab cycles through the panel, Shift+Tab goes the other way, and closing
 * returns focus to whatever opened it (A5). Escape is handled by each caller because
 * what "cancel" means differs.
 */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    if (!active) return
    const panel = ref.current
    const opener = document.activeElement as HTMLElement | null

    const items = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
        (el) => el.offsetParent !== null
      )

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const focusable = items()
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const current = document.activeElement
      if (event.shiftKey && (current === first || !panel?.contains(current))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (current === last || !panel?.contains(current))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [ref, active])
}
