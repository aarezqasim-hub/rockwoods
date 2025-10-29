import { useAuth } from "@/src/hooks/use-auth"
import { useRouter } from "next/router"
import { useEffect } from "react"
import AppLayout from "@/src/components/layout/AppLayout"
import TestCreation from "@/src/pages/teacher/TestCreation"
import { Skeleton } from "@/src/components/ui/skeleton"

export default function CreateTestPage() {
  const { profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && (!profile || !['TEACHER', 'ADMIN'].includes(profile.role))) {
      router.push('/')
    }
  }, [profile, loading, router])

  if (loading || !profile || !['TEACHER', 'ADMIN'].includes(profile.role)) {
    return (
      <AppLayout>
        <div className="space-y-6" style={{ backgroundColor: '#222831', minHeight: '100vh', padding: '24px' }}>
          <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 w-full rounded" style={{ backgroundColor: '#393E46' }}></div>
              ))}
            </div>
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-8 w-full rounded" style={{ backgroundColor: '#393E46' }}></div>
              ))}
            </div>
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <TestCreation />
    </AppLayout>
  )
}