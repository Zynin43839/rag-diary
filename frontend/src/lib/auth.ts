'use client'

import { API_BASE_URL } from './config'
import { refreshAccessToken } from './session'

export interface AuthUser {
  id: string
  email?: string | null
}

export interface AuthResult {
  user: AuthUser | null
  needsEmailConfirmation?: boolean
}

async function postJson(path: string, body: unknown) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`)
  }
  return data
}

export async function register(email: string, password: string): Promise<AuthResult> {
  return (await postJson('/auth/register', { email, password })) as AuthResult
}

export async function login(email: string, password: string): Promise<AuthResult> {
  return (await postJson('/auth/login', { email, password })) as AuthResult
}

export interface MeResult {
  user: AuthUser | null
  /**
   * True when the answer is "we could not ask" rather than "you are signed out".
   * A 429 or a 5xx must not be read as a logout: that would hide the user's own
   * entries behind a login wall and look like a session drop that never happened.
   */
  unavailable: boolean
  status?: number
}

async function requestMe(): Promise<Response> {
  return fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include' })
}

export async function fetchMe(): Promise<MeResult> {
  try {
    let res = await requestMe()
    if (res.status === 401 && (await refreshAccessToken())) {
      res = await requestMe()
    }
    if (res.status === 401) {
      // A real 401 after the one refresh attempt: this browser has no session.
      return { user: null, unavailable: false, status: 401 }
    }
    if (!res.ok) {
      // 429, a gateway error, anything else: the session may still be valid, so
      // report "unknown" and leave the cookie alone.
      return { user: null, unavailable: true, status: res.status }
    }
    const data = await res.json().catch(() => ({}))
    return { user: (data?.user as AuthUser) ?? null, unavailable: false, status: res.status }
  } catch {
    // Network failure: unknown, not signed out.
    return { user: null, unavailable: true }
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })
  } catch {
    // Clearing client state still signs this tab out; the cookie expires on
    // its own if the network is down.
  }
}
