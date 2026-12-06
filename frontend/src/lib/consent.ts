'use client'

import { api } from '@/lib/api'

/**
 * The consent record lives on the server, not in this browser.
 *
 * It used to be a localStorage flag, which meant the server could not tell
 * whether a user had agreed and had to trust an `allowAi` boolean sent by the
 * client. The server now owns the decision; these helpers only read and write it.
 */
export type ConsentState = {
  granted: boolean
  decidedAt: string | null
  policyVersion: string | null
}

const EMPTY: ConsentState = { granted: false, decidedAt: null, policyVersion: null }

export async function fetchConsent(): Promise<ConsentState> {
  const { data, error } = await api.consent.get()
  if (error || !data) return EMPTY
  return data as ConsentState
}

export async function grantConsent(): Promise<ConsentState> {
  const { data, error } = await api.consent.post()
  if (error || !data) throw new Error(String(error?.value ?? 'Consent could not be recorded'))
  return data as ConsentState
}

export async function withdrawConsent(): Promise<ConsentState> {
  const { data, error } = await api.consent.delete()
  if (error || !data) throw new Error(String(error?.value ?? 'Consent could not be withdrawn'))
  return data as ConsentState
}
