import { useAuth } from "@/src/hooks/use-auth"
import { useRouter } from "next/router"
import { useEffect } from "react"
import AppLayout from "@/src/components/layout/AppLayout"
import AssignmentWorkflow from "@/src/pages/admin/AssignmentWorkflow"

export default function AssignmentsPage() {
  const { profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && (!profile || profile.role !== 'ADMIN')) {
      router.push('/')
    }
  }, [profile, loading, router])

  if (loading || !profile || profile.role !== 'ADMIN') {
    return <div>Loading...</div>
  }

  return (
    <AppLayout>
      <AssignmentWorkflow />
    </AppLayout>
  )
}