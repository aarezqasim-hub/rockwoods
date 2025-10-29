import { useState, useEffect } from 'react'
import { useAuth } from '@/src/hooks/use-auth'
import { Button } from '@/src/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card'
import { Badge } from '@/src/components/ui/badge'
import { useToast } from '@/src/components/ui/use-toast'
import { Clock, User, FileText } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

export default function PendingGradingPage() {
  const { profile } = useAuth()
  const { toast } = useToast()
  const [pendingAttempts, setPendingAttempts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.user_id) {
      fetchPendingGrading()
    }
  }, [profile])

  const fetchPendingGrading = async () => {
    try {
      const response = await fetch(`/api/teacher/pending-grading?teacherId=${profile!.user_id}`)
      if (!response.ok) throw new Error('Failed to fetch')
      
      const data = await response.json()
      setPendingAttempts(data)
      setLoading(false)
    } catch (error) {
      toast({ title: 'Error loading pending grading', variant: 'destructive' })
      setLoading(false)
    }
  }

  if (loading) return <div>Loading pending grading...</div>

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Pending Grading</h1>
          <p className="text-muted-foreground">
            {pendingAttempts.length} test submissions waiting for review
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/">Back to Dashboard</Link>
        </Button>
      </div>

      {pendingAttempts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No pending grading</h3>
            <p className="text-muted-foreground">
              All submissions have been graded or no tests with short answers have been submitted yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {pendingAttempts.map((attempt) => (
            <Card key={attempt.id}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">
                        {attempt.student.first_name} {attempt.student.last_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span>{attempt.test.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Submitted {formatDistanceToNow(new Date(attempt.submitted_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">Pending Review</Badge>
                    <Button asChild>
                      <Link href={`/teacher/grade/${attempt.id}`}>
                        Grade Now
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}