// Create a singleton QueryClient instance outside the component
// This prevents recreation on every render and preserves cached data
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry failed requests 3 times in production, 1 time in development
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.status >= 400 && error?.status < 500) {
          return false;
        }
        return process.env.NODE_ENV === 'production' ? failureCount < 3 : failureCount < 1;
      },
      // Cache data for 10 minutes by default
      staleTime: 10 * 60 * 1000, // 10 minutes
      // Keep data in cache for 30 minutes
      gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
      // Refetch on window focus for real-time data
      refetchOnWindowFocus: false,
      // Refetch on reconnect for better UX
      refetchOnReconnect: true,
      // Only refetch on mount if data is stale
      refetchOnMount: true,
    },
    mutations: {
      // Retry mutations once on failure
      retry: (failureCount, error: any) => {
        // Don't retry mutations on client errors
        if (error?.status >= 400 && error?.status < 500) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});

import type { AppProps } from 'next/app'
import { Toaster } from "@/src/components/ui/toaster"
import { Toaster as Sonner } from "@/src/components/ui/sonner"
import { TooltipProvider } from "@/src/components/ui/tooltip"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AuthProvider } from "@/src/hooks/use-auth"
import { ErrorBoundary } from "@/src/components/ErrorBoundary"
import "@/src/index.css"

export default function App({ Component, pageProps }: AppProps) {

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AuthProvider>
            <Component {...pageProps} />
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}