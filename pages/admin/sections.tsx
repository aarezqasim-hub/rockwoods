import { useAuth } from "@/src/hooks/use-auth"
import { useRouter } from "next/router"
import { useEffect } from "react"
import AppLayout from "@/src/components/layout/AppLayout"
import SectionManagement from "@/src/pages/admin/SectionManagement"
import { Skeleton } from "@/src/components/ui/skeleton"

export default function SectionsPage() {
  const { profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && (!profile || profile.role !== 'ADMIN')) {
      router.push('/')
    }
  }, [profile, loading, router])

  if (loading || !profile || profile.role !== 'ADMIN') {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <SectionManagement />
    </AppLayout>
  )
}