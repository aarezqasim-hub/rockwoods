import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

interface QuestionResult {
  questionId: string
  questionText: string
  studentAnswer: string
  correctAnswer: string
  isCorrect: boolean | null
  points: number
  explanation?: string
}

interface TestResults {
  testId: string
  testTitle: string
  totalScore: number // percentage
  maxScore: number // raw max points
  timeSpent: number // seconds
  submittedAt: string
  questionResults: QuestionResult[]
  summary: {
    totalQuestions: number
    correctAnswers: number
    incorrectAnswers: number
    needsGrading: number
  }
}

async function handler(req: AuthenticatedRequest, res: NextApiResponse<TestResults | { error: string; message?: string }>) {
  if (req.method === 'GET') {
    try {
      const { testId } = req.query
      const currentUser = req.user
      const userId = currentUser.id

      // AUTHORIZATION: Only students can view their test results
      if (currentUser.profile.role !== 'STUDENT') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'Only students can view test results'
        })
      }

      if (!testId || typeof testId !== 'string') {
        return res.status(400).json({ error: 'Test ID is required' })
      }

      // Find the latest GRADED attempt for this student and test
      const attempt = await prisma.testAttempt.findFirst({
        where: {
          test_id: testId,
          student_id: userId,
          status: 'GRADED'
        },
        orderBy: { submitted_at: 'desc' },
        select: {
          total_score: true,
          started_at: true,
          submitted_at: true,
          test: {
            select: {
              id: true,
              title: true
            }
          },
          answers: {
            select: {
              answer: true,
              is_correct: true,
              points: true,
              question: {
                select: {
                  id: true,
                  text: true,
                  type: true,
                  options: true,
                  correct_answer: true,
                  explanation: true
                }
              }
            }
          }
        }
      })

      if (!attempt) {
        return res.status(404).json({ error: 'No graded attempt found for this test' })
      }

      // Compute maxScore from test questions
      const testQuestions = await prisma.testQuestion.findMany({
        where: { test_id: testId },
        select: { points: true }
      })
      const maxScore = testQuestions.reduce((sum, tq) => sum + tq.points, 0)

      // Compute timeSpent from dates
      let timeSpent = 0
      if (attempt.started_at && attempt.submitted_at) {
        timeSpent = Math.round((attempt.submitted_at.getTime() - attempt.started_at.getTime()) / 1000)
      }

      // Build question results
      const questionResults: QuestionResult[] = attempt.answers.map(answer => {
        const question = answer.question
        const options = Array.isArray(question.options) ? question.options : []
        const studentAnswer = (answer.answer || '').trim()

        // Fix: Handle correct answer format conversion
        let correctText = ''


        if (question.correct_answer) {
          if (question.type === 'TRUE_FALSE') {
            // For TRUE_FALSE questions, correct answer is "true" or "false"
            correctText = question.correct_answer === 'true' ? 'True' : 'False'

          } else if (question.type === 'MCQ') {
            if (/^\d+$/.test(question.correct_answer)) {
              // Correct answer is stored as number (1, 2, 3, 4) - convert to option text
              const index = parseInt(question.correct_answer, 10) - 1 // Convert to 0-based index
              correctText = options && options[index] ? options[index].toString().trim() : `Option ${question.correct_answer}`

            } else {
              // Correct answer is stored as letter (A, B, C, D) - convert to option text
              const letterToIndex: { [key: string]: number } = { 'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4, 'F': 5 }
              const index = letterToIndex[question.correct_answer.toUpperCase()]
              if (index !== undefined && options && options[index]) {
                correctText = options[index].toString().trim()
              } else {
                correctText = question.correct_answer // Just show the letter
              }
            }
          } else {
            // For SHORT_ANSWER or other types, use the correct answer as-is
            correctText = question.correct_answer

          }
        } else {
          correctText = 'No correct answer'

        }



        return {
          questionId: question.id,
          questionText: question.text,
          questionType: question.type,
          options: question.options,
          studentAnswer,
          correctAnswer: correctText,
          isCorrect: answer.is_correct,
          points: answer.points,
          explanation: question.explanation
        }
      })

      // Compute summary
      const totalQuestions = questionResults.length
      const correctAnswers = questionResults.filter(q => q.isCorrect === true).length
      const incorrectAnswers = totalQuestions - correctAnswers
      const needsGrading = 0 // Since GRADED

      // Compute percentage
      const totalScorePercentage = maxScore > 0 ? Math.round((attempt.total_score / maxScore) * 100) : 0

      const results: TestResults = {
        testId: attempt.test.id,
        testTitle: attempt.test.title,
        totalScore: totalScorePercentage,
        maxScore,
        timeSpent,
        submittedAt: attempt.submitted_at.toISOString(),
        questionResults,
        summary: {
          totalQuestions,
          correctAnswers,
          incorrectAnswers,
          needsGrading
        }
      }

      res.status(200).json(results)
    } catch (error) {
      console.error('Error fetching test results:', error)
      res.status(500).json({ error: 'Failed to fetch test results' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

// Apply authentication to all requests
export default withAuth(handler)