'use client'

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { AppSidebar } from "@/components/sidebar/app-sidebar"
import { MobileNav } from "@/components/sidebar/mobile-nav"
import { TopBar } from "@/components/layout/top-bar"
import { useAuth } from "@/utils/auth-context"
import { useT } from "@/lib/i18n"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, authUnavailable } = useAuth()
  const router = useRouter()
  const t = useT()

  /**
   * A real 401 means this browser has no session, so send it to the login page.
   * A 429 / 5xx / offline answer is NOT that: `authUnavailable` keeps us here,
   * because pushing a signed-in person to the login page would look like a
   * session drop that never happened.
   */
  useEffect(() => {
    if (loading || user || authUnavailable) return
    const next = window.location.pathname + window.location.search
    const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/'
    router.replace(`/login?next=${encodeURIComponent(safeNext)}`)
  }, [loading, user, authUnavailable, router])

  // While the session check could not be answered, do not render the guest
  // prompts: "log in to see your entries" would be a claim we cannot make.
  const unknownSession = !loading && !user && authUnavailable

  return (
    <div className="flex min-h-screen bg-pa-paper">
      <AppSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main id="main" className="flex-1 px-4 py-6 pb-28 md:px-8 md:py-8 md:pb-10">
          <div className="mx-auto w-full max-w-6xl xl:max-w-7xl">
            {unknownSession ? (
              <p role="status" className="pa-sheet text-center text-pa-pencil">
                {t('auth.checkFailed')}
              </p>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <MobileNav />
    </div>
  )
}
