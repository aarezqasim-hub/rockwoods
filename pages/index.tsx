import { useAuth } from "@/src/hooks/use-auth"
import { useRouter } from "next/router"
import { useEffect } from "react"
import { Loader2 } from "lucide-react"
import AppLayout from "@/src/components/layout/AppLayout"
import StudentDashboard from "@/src/pages/student/Dashboard"
import { TeacherDashboard } from "@/src/pages/teacher/Dashboard"
import { AdminDashboard } from "@/src/pages/admin/Dashboard"

export default function Home() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user || !profile) {
    return null
  }

  const DashboardComponent = () => {
    switch (profile.role) {
      case 'STUDENT':
        return <StudentDashboard />
      case 'TEACHER':
        return <TeacherDashboard />
      case 'ADMIN':
        return <AdminDashboard />
      default:
        return <div>Invalid role</div>
    }
  }

  return (
    <AppLayout>
      <DashboardComponent />
    </AppLayout>
  )
}