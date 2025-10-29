import { useAuth } from "@/src/hooks/use-auth"
import { useRouter } from "next/router"
import { useEffect } from "react"
import AppLayout from "@/src/components/layout/AppLayout"
import QuestionBank from "@/src/pages/teacher/QuestionBank"
import { Skeleton } from "@/src/components/ui/skeleton"

export default function QuestionsPage() {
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
          <div className="flex justify-between">
            <div className="h-8 w-48 rounded" style={{ backgroundColor: '#393E46' }}></div>
            <div className="h-10 w-32 rounded" style={{ backgroundColor: '#393E46' }}></div>
          </div>
          <div className="grid gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 w-full rounded" style={{ backgroundColor: '#393E46' }}></div>
            ))}
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <QuestionBank />
    </AppLayout>
  )
}