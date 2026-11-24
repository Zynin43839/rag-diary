'use client'

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useState, type ReactNode } from "react"
import { AuthProvider } from "@/utils/auth-context"
import { ToastProvider } from "@/components/ui/toast"
import { ConfirmProvider } from "@/components/ui/confirm"
import { AiConsentProvider } from "@/components/ui/ai-consent"
import { I18nProvider } from "@/lib/i18n"

export default function Providers({ children }: { children: ReactNode }) {
    // Defaults matter here: the library default is staleTime 0 with refetch on
    // window focus, so every tab switch re-downloaded the whole diary. Thirty
    // seconds of freshness removes that without making the data feel stale, and
    // fewer requests also means less personal data on the wire.
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 30_000,
                        gcTime: 5 * 60_000,
                        refetchOnWindowFocus: false,
                        retry: 1,
                    },
                },
            })
    )

    return (
        <QueryClientProvider client={queryClient}>
            <I18nProvider>
                <ToastProvider>
                    <ConfirmProvider>
                        <AiConsentProvider>
                            <AuthProvider>
                                {children}
                            </AuthProvider>
                        </AiConsentProvider>
                    </ConfirmProvider>
                </ToastProvider>
            </I18nProvider>
        </QueryClientProvider>
    )
}
