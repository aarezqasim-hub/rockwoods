import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '@/src/hooks/use-auth'
import { Button } from '@/src/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card'
import { Input } from '@/src/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select'
import { Textarea } from '@/src/components/ui/textarea'
import { Badge } from '@/src/components/ui/badge'
import { useToast } from '@/src/components/ui/use-toast'
import { apiClient } from '@/src/lib/api-client'

export default function GradeAttemptPage() {
  const router = useRouter()
  const { attemptId } = router.query
  const { profile } = useAuth()
  const { toast } = useToast()
  
  const [attempt, setAttempt] = useState<any>(null)
  const [grades, setGrades] = useState<Record<string, { points: number; feedback: string }>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (attemptId && profile?.user_id) {
      fetchAttemptDetails()
    }
  }, [attemptId, profile])

  const fetchAttemptDetails = async () => {
    try {
      const data = await apiClient.teacher.getAttemptDetails(attemptId as string, profile!.user_id)
      setAttempt(data)
      
      const initialGrades: Record<string, { points: number; feedback: string }> = {}
      data.questionDetails.forEach((qd: any) => {
        // Only initialize grades for questions that need manual grading (SHORT_ANSWER with null is_correct)
        if (qd.answer.is_correct === null) {
          initialGrades[qd.question.id] = {
            points: qd.answer.earned_points || 0,
            feedback: ''
          }
        }
      })
      setGrades(initialGrades)
      setLoading(false)
    } catch (error) {
      console.error('Error:', error)
      toast({ title: 'Error loading attempt', variant: 'destructive' })
      router.push('/')
    }
  }

  const handleGradeChange = (questionId: string, field: 'points' | 'feedback', value: string | number) => {
    setGrades(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        [field]: value
      }
    }))
  }

  const handleSubmitGrades = async () => {
    if (!attempt || !profile?.user_id) return

    setSubmitting(true)
    try {
      const answerGrades = Object.entries(grades).map(([questionId, grade]) => ({
        question_id: questionId,
        points: Number(grade.points),
        feedback: grade.feedback
      }))

      await apiClient.attempts.grade(attemptId as string, profile.user_id, answerGrades)

      toast({ title: 'Grades submitted successfully' })
      router.push('/')
    } catch (error) {
      toast({ title: 'Error submitting grades', variant: 'destructive' })
    }
    setSubmitting(false)
  }

  if (loading) return <div>Loading...</div>
  if (!attempt) return <div>Attempt not found</div>

  const questionsNeedingGrading = attempt.questionDetails.filter((qd: any) => qd.answer.is_correct === null)
  const totalPossiblePoints = attempt.questionDetails.reduce((sum: number, qd: any) => sum + qd.question.points, 0)
  const currentScore = attempt.questionDetails.reduce((sum: number, qd: any) => {
    if (qd.answer.is_correct === null) {
      return sum + (grades[qd.question.id]?.points || 0)
    }
    return sum + (qd.answer.earned_points || 0)
  }, 0)

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Grade Attempt</h1>
          <p className="text-muted-foreground">
            Student: {attempt.student.name} • Test: {attempt.test.title}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold">
            Score: {currentScore} / {totalPossiblePoints}
          </p>
          <p className="text-sm text-muted-foreground">
            {Math.round((currentScore / totalPossiblePoints) * 100)}%
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {questionsNeedingGrading.map((qd: any, index: number) => (
          <Card key={qd.question.id}>
            <CardHeader>
              <CardTitle className="text-base flex justify-between">
                <span>Question {index + 1}</span>
                <Badge variant="outline">{qd.question.points} pts</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="font-medium">{qd.question.text}</p>
              
              <div>
                <p className="text-sm font-medium mb-2">Student Answer:</p>
                <div className="p-3 bg-gray-50 rounded">
                  {qd.answer.chosen || 'No answer provided'}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Points (max {qd.question.points})</label>
                  <Select
                    value={String(grades[qd.question.id]?.points || 0)}
                    onValueChange={(value) => handleGradeChange(qd.question.id, 'points', Number(value))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: qd.question.points + 1 }, (_, i) => (
                        <SelectItem key={i} value={String(i)}>
                          {i} {i === 1 ? 'point' : 'points'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Feedback</label>
                  <Textarea
                    placeholder="Add feedback..."
                    value={grades[qd.question.id]?.feedback || ''}
                    onChange={(e) => handleGradeChange(qd.question.id, 'feedback', e.target.value)}
                    rows={2}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => router.push('/')}>
          Cancel
        </Button>
        <Button onClick={handleSubmitGrades} disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Grades'}
        </Button>
      </div>
    </div>
  )
}