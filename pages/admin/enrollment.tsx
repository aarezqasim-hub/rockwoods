import { useAuth } from "@/src/hooks/use-auth"
import { useRouter } from "next/router"
import { useEffect } from "react"
import AppLayout from "@/src/components/layout/AppLayout"
import StudentEnrollment from "@/src/pages/admin/StudentEnrollment"

export default function EnrollmentPage() {
  const { profile, loading } = useAuth()
  const router = useRouter()



  useEffect(() => {


    if (!loading && !profile) {

      router.push('/auth');
    } else if (!loading && profile && profile.role !== 'ADMIN') {

      router.push('/');
    }
  }, [profile, loading, router])

  if (loading || !profile || profile.role !== 'ADMIN') {

    return <div>Loading...</div>
  }



  return (
    <AppLayout>
      <StudentEnrollment />
    </AppLayout>
  )
}