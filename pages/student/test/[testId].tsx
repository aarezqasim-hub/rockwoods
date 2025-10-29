import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '@/src/hooks/use-auth'
import { Button } from '@/src/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/src/components/ui/radio-group'
import { Label } from '@/src/components/ui/label'
import { Progress } from '@/src/components/ui/progress'
import { Clock, CheckCircle, Loader2 } from 'lucide-react'
import { apiClient } from '@/src/lib/api-client'
import { useToast } from '@/src/components/ui/use-toast'

export default function TestTakingPage() {
  const router = useRouter()
  const { testId } = router.query
  const { profile } = useAuth()
  const { toast } = useToast()
  
  const [test, setTest] = useState<any>(null)

  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [startTime, setStartTime] = useState<number>(0)
  const attemptCreationRef = useRef(false)

  useEffect(() => {
    if (testId && profile?.user_id) {
      fetchTest()
    }
    
    // Cleanup on unmount
    return () => {
      setTimeLeft(0)
      attemptCreationRef.current = false
    }
  }, [testId, profile])

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null
    
    if (timeLeft > 0) {
      timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000)
    } else if (timeLeft === 0 && test && attemptId) {
      handleSubmit()
    }
    
    return () => {
      if (timer) {
        clearTimeout(timer)
      }
    }
  }, [timeLeft, test, attemptId])

  const fetchTest = async () => {
    try {
      const testData = await apiClient.tests.take(testId as string)
      setTest(testData)
      setAnswers(testData.questions.reduce((acc, q) => {
        acc[q.id] = '';
        return acc;
      }, {} as Record<string, string>))
      setTimeLeft(testData.duration * 60)
      if (!attemptCreationRef.current && !attemptId) {
        attemptCreationRef.current = true
        try {
          const attemptData = await apiClient.attempts.create({
            test_id: testId as string,
            student_id: profile.user_id
          })
          setAttemptId(attemptData.id)
          setStartTime(Date.now())
        } catch (error: any) {
          toast({
            title: error.message || 'Failed to start test attempt',
            variant: 'destructive'
          })
          router.push('/student/tests')
        }
      }
      setLoading(false)
    } catch (error) {
      toast({ title: 'Error loading test', variant: 'destructive' })
      router.push('/student/tests')
    }
  }

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }))
  }

  const handleSubmit = async () => {
    if (!test || !profile?.user_id || !attemptId) return
    
    setSubmitting(true)
    // Validate all questions are answered (regardless of time)
    const unansweredQuestions = test.questions.filter(q => !answers[q.id] || answers[q.id].trim() === '')
    if (unansweredQuestions.length > 0 && timeLeft > 0) {
      toast({ 
        title: `Please answer all questions (${unansweredQuestions.length} remaining)`, 
        variant: 'destructive' 
      })
      setSubmitting(false)
      return
    }
    try {
      const answersArray = test.questions.map((question) => ({
        question_id: question.id,
        answer: answers[question.id] || ''
      }))

      const timeSpent = Math.floor((Date.now() - startTime) / 1000)
      await apiClient.attempts.submit(attemptId, answersArray, timeSpent)

      toast({ title: 'Test submitted successfully' })
      router.push('/student/tests')
    } catch (error) {
      toast({ title: 'Error submitting test', variant: 'destructive' })
    }
    setSubmitting(false)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  )

  if (!test) return <div>Test not found</div>

  const progress = ((currentQuestion + 1) / test.questions.length) * 100
  const question = test.questions[currentQuestion]

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">{test.title}</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span className={timeLeft < 300 ? 'text-red-500 font-bold' : ''}>
              {formatTime(timeLeft)}
            </span>
          </div>
          <Button onClick={handleSubmit} disabled={submitting || !attemptId}>
            {submitting ? 'Submitting...' : 'Submit Test'}
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Question {currentQuestion + 1} of {test.questions.length}</span>
          <span>{Object.keys(answers).filter((id) => answers[id] !== '').length} answered</span>
        </div>
        <Progress value={progress} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Question {currentQuestion + 1}
            {answers[question.id] && <CheckCircle className="h-5 w-5 text-green-500" />}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-lg">{question.text}</p>
          
          {question.type === 'MCQ' && (
            <RadioGroup
              value={answers[question.id] || ''}
              onValueChange={(value) => handleAnswerChange(question.id, value)}
            >
              {question.options.map((option: string, index: number) => {
                const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
                return (
                  <div key={index} className="flex items-center space-x-2">
                    <RadioGroupItem value={optionLetter} id={`option-${index}`} />
                    <Label htmlFor={`option-${index}`}>{optionLetter}. {option}</Label>
                  </div>
                );
              })}
            </RadioGroup>
          )}
          
          {question.type === 'TRUE_FALSE' && (
            <RadioGroup
              value={answers[question.id] || ''}
              onValueChange={(value) => handleAnswerChange(question.id, value)}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="true" id="true" />
                <Label htmlFor="true">True</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="false" id="false" />
                <Label htmlFor="false">False</Label>
              </div>
            </RadioGroup>
          )}
          
          {question.type === 'SHORT_ANSWER' && (
            <textarea
              value={answers[question.id] || ''}
              onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              placeholder="Enter your answer here..."
              className="w-full p-3 border rounded-lg min-h-[120px] resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            />
          )}
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
          disabled={currentQuestion === 0}
        >
          Previous
        </Button>
        <Button
          onClick={() => setCurrentQuestion(Math.min(test.questions.length - 1, currentQuestion + 1))}
          disabled={currentQuestion === test.questions.length - 1}
        >
          Next
        </Button>
      </div>
    </div>
  )
}