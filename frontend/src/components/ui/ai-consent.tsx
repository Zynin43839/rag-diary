'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { fetchConsent, grantConsent, withdrawConsent } from '@/lib/consent'
import { indexAllMissing } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { useFocusTrap } from '@/lib/useFocusTrap'

type EnsureFn = () => Promise<boolean>

type ConsentValue = {
  /** Resolves true when the server already holds consent, otherwise opens the dialog. */
  ensure: EnsureFn
  granted: boolean
  loading: boolean
  /** Same as ensure: the dialog is the notice, so consent is never granted silently. */
  grant: EnsureFn
  withdraw: () => Promise<void>
}

const AiConsentContext = createContext<ConsentValue | undefined>(undefined)

/**
 * Consent gate required by NFR-03 / BR-06: diary text leaves the system for the
 * external AI provider, so the user must be informed and accept first.
 *
 * The record is read from the server on load. A browser flag used to stand in for
 * it, which meant the server had to trust whatever the client said.
 */
export function AiConsentProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [granted, setGranted] = useState(false)
  const [loading, setLoading] = useState(true)
  const grantedRef = useRef(false)
  const ready = useRef<Promise<void>>(Promise.resolve())
  const resolver = useRef<((value: boolean) => void) | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  useFocusTrap(panel, open)
  const t = useT()

  const setState = useCallback((value: boolean) => {
    grantedRef.current = value
    setGranted(value)
  }, [])

  useEffect(() => {
    ready.current = fetchConsent()
      .then((state) => {
        setState(state.granted)
        // Entries written while consent was off carry no vector; fill them in.
        if (state.granted) void indexAllMissing()
      })
      .catch(() => setState(false))
      .finally(() => setLoading(false))
  }, [setState])

  const ensureAiConsent = useCallback<EnsureFn>(async () => {
    await ready.current
    if (grantedRef.current) return true
    setOpen(true)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
    })
  }, [])

  const settle = useCallback(
    async (accepted: boolean) => {
      if (accepted) {
        try {
          await grantConsent()
          setState(true)
          // Fire and forget: the answer does not depend on the backfill, and the
          // next visit retries whatever is left.
          void indexAllMissing()
        } catch {
          setOpen(false)
          resolver.current?.(false)
          resolver.current = null
          return
        }
      }
      setOpen(false)
      resolver.current?.(accepted)
      resolver.current = null
    },
    [setState]
  )

  const withdraw = useCallback(async () => {
    await withdrawConsent()
    setState(false)
  }, [setState])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void settle(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, settle])

  const value = useMemo<ConsentValue>(
    () => ({ ensure: ensureAiConsent, granted, loading, grant: ensureAiConsent, withdraw }),
    [ensureAiConsent, granted, loading, withdraw]
  )

  return (
    <AiConsentContext.Provider value={value}>
      {children}
      {open && (
        <div
          ref={panel}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-pa-ink/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-consent-title"
        >
          <div className="pa-sheet w-full max-w-md">
            <h2
              id="ai-consent-title"
              className="font-serif text-xl font-semibold text-pa-ink"
            >
              {t('consent.title')}
            </h2>
            <p className="mt-3 text-sm text-pa-pencil">
              {t('consent.body1')} {t('consent.body2')} {t('consent.body3')}
            </p>
            <p className="mt-3 text-sm text-pa-pencil">{t('consent.body4')}</p>
            <p className="mt-3 text-sm text-pa-pencil">{t('consent.body5')}</p>
            <p className="mt-3 text-sm text-pa-pencil">{t('consent.body6')}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="pa-btn pa-btn-stamp"
                onClick={() => void settle(false)}
              >
                {t('consent.decline')}
              </button>
              <button
                type="button"
                autoFocus
                className="pa-btn pa-btn-ink"
                onClick={() => void settle(true)}
              >
                {t('consent.accept')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AiConsentContext.Provider>
  )
}

export function useAiConsent(): EnsureFn {
  const ctx = useContext(AiConsentContext)
  if (!ctx) throw new Error('useAiConsent must be used within an AiConsentProvider')
  return ctx.ensure
}

/** The settings screen needs the state and the withdraw action, not just the gate. */
export function useConsentState(): ConsentValue {
  const ctx = useContext(AiConsentContext)
  if (!ctx) throw new Error('useConsentState must be used within an AiConsentProvider')
  return ctx
}
