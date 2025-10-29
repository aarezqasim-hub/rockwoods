import { useAuth } from "@/src/hooks/use-auth"
import { useRouter } from "next/router"
import { useEffect } from "react"
import { Loader2 } from "lucide-react"

export default function TestTakingPage() {
  const { profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading) {
      if (!profile || profile.role !== 'STUDENT') {
        router.push('/')
      } else {
        // Redirect to the new test-taking route
        // This assumes testId is passed as a query parameter
        const testId = router.query.testId as string
        if (testId) {
          router.replace(`/student/test/${testId}`)
        } else {
          router.push('/student/tests')
        }
      }
    }
  }, [profile, loading, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  )
}