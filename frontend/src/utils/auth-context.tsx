'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import {
  fetchMe,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  type AuthResult,
  type AuthUser,
} from '@/lib/auth'
import { skipsSessionProbe } from '@/lib/public-routes'

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  /**
   * The last session check could not be answered (429, 5xx, offline). Kept apart
   * from `user === null`, which means "signed out for real".
   */
  authUnavailable: boolean
  login: (email: string, password: string) => Promise<AuthResult>
  register: (email: string, password: string) => Promise<AuthResult>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checked, setChecked] = useState(false)
  const [authUnavailable, setAuthUnavailable] = useState(false)
  const queryClient = useQueryClient()
  const pathname = usePathname()
  const skipProbe = skipsSessionProbe(pathname)

  // Derived, not stored: a page that never asks is never "loading", and a page that
  // does ask is loading until its answer arrives. Deriving it means the first render
  // of a protected route already knows the session is unknown, so the dashboard does
  // not redirect a signed-in person to the login page for one frame.
  const loading = !skipProbe && !checked

  useEffect(() => {
    // A marketing page asks nobody: the answer would not change what it shows, and
    // a guest would otherwise fill the console with two 401s before reading anything.
    // The question is asked once per page load, on the first route that needs it.
    if (skipProbe || checked) return

    let active = true
    fetchMe()
      .then((me) => {
        if (!active) return
        if (me.unavailable) {
          // Do not touch `user`: whatever we knew before is still the best answer,
          // and clearing it would show a signed-in person as a guest.
          setAuthUnavailable(true)
          return
        }
        setAuthUnavailable(false)
        setUser(me.user)
      })
      .catch(() => {
        // Never reached today (fetchMe does not throw), kept so a future change
        // cannot leave the app stuck on `loading`.
        if (active) setAuthUnavailable(true)
      })
      .finally(() => {
        if (active) setChecked(true)
      })
    return () => {
      active = false
    }
  }, [skipProbe, checked])

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiLogin(email, password)
    queryClient.clear()
    setUser(result.user)
    // The sign-in response is the answer the probe would have asked for.
    if (result.user) setChecked(true)
    return result
  }, [queryClient])

  const register = useCallback(async (email: string, password: string) => {
    const result = await apiRegister(email, password)
    if (result.user) {
      queryClient.clear()
      setUser(result.user)
      setChecked(true)
    }
    return result
  }, [queryClient])

  const logout = useCallback(() => {
    // Clearing local state is immediate; the server clears the httpOnly
    // cookies in the background.
    void apiLogout()
    // Drop any cached data belonging to the previous user so it can never be
    // shown to the next person who signs in on this device.
    queryClient.clear()
    setUser(null)
  }, [queryClient])

  return (
    <AuthContext.Provider value={{ user, loading, authUnavailable, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}

/**
 * Call before performing a protected action (write / search / chat).
 * Sends guests to the login page and returns false so the caller can bail out.
 *
 * When the session check could not be answered (429 / 5xx / offline) it does NOT
 * redirect: pushing someone to the login page while their cookie is still valid
 * is exactly the false sign-out this split exists to avoid. It returns false and
 * leaves the banner to explain what happened.
 */
export function useRequireAuth(): () => boolean {
  const { user, authUnavailable } = useAuth()
  const router = useRouter()
  return useCallback(() => {
    if (!user) {
      if (authUnavailable) return false
      const next = window.location.pathname + window.location.search
      const safeNext =
        next.startsWith('/') && !next.startsWith('//') ? next : '/'
      router.push(`/login?next=${encodeURIComponent(safeNext)}`)
      return false
    }
    return true
  }, [user, authUnavailable, router])
}
