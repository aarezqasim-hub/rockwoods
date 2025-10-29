import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { testId } = req.query

  if (req.method === 'POST') {
    try {
      const currentUser = req.user
      const userId = currentUser.id

      // Parse JSON if it's a string
      let body = req.body
      if (typeof req.body === 'string') {
        body = JSON.parse(req.body)
      }

      const { answers, timeSpent } = body

      // AUTHORIZATION: Only students can submit tests
      if (currentUser.profile.role !== 'STUDENT') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'Only students can submit tests'
        })
      }

      if (!answers || !Array.isArray(answers)) {
        return res.status(400).json({ error: 'Answers are required' })
      }

      // Get test with questions to validate and grade
      const test = await prisma.test.findUnique({
        where: { id: testId as string },
        include: {
          questions: {
            include: {
              question: true
            },
            orderBy: { order_index: 'asc' }
          },

        }
      })

      if (!test) {
        return res.status(404).json({ error: 'Test not found' })
      }

      // Create attempt on submit
      const activeAttempt = await prisma.testAttempt.create({
        data: {
          test_id: testId as string,
          student_id: userId,
          status: 'SUBMITTED',
          submitted_at: new Date()
        }
      })

      // Auto-grade the answers
      let totalScore = 0
      let maxScore = 0
      const gradedAnswers = []

      for (const testQuestion of test.questions) {
        const question = testQuestion.question
        const studentAnswer = answers.find(a => a.question_id === question.id)
        maxScore += testQuestion.points

        let isCorrect = false
        let points = 0

        if (studentAnswer) {
          // For MCQ questions, check if answer matches correct answer
          if (question.type === 'MCQ') {
            isCorrect = studentAnswer.answer === question.correct_answer
            points = isCorrect ? testQuestion.points : 0
          } else if (question.type === 'SHORT_ANSWER') {
            // For short answer, we'll mark as needs grading for now
            // In a real implementation, you might use AI or manual grading
            isCorrect = null // null means needs manual grading
            points = 0
          }
        }

        totalScore += points

        gradedAnswers.push({
          question_id: question.id,
          answer: studentAnswer?.answer || null,
          is_correct: isCorrect,
          points: points,
          feedback: null
        })
      }

      // Calculate percentage score
      const percentageScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0

      // Update the attempt with results
      const updatedAttempt = await prisma.testAttempt.update({
        where: { id: activeAttempt.id },
        data: {
          total_score: percentageScore,
          answers: {
            createMany: {
              data: gradedAnswers
            }
          }
        },
        include: {
          answers: {
            include: {
              question: {
                select: {
                  text: true,
                  correct_answer: true,
                  explanation: true
                }
              }
            }
          }
        }
      })

      // Prepare detailed results
      const results = {
        testId: test.id,
        testTitle: test.title,
        totalScore: percentageScore,
        maxScore: 100,
        timeSpent: timeSpent || 0,
        submittedAt: updatedAttempt.submitted_at,
        questionResults: updatedAttempt.answers.map(answer => ({
          questionId: answer.question_id,
          questionText: answer.question.text,
          studentAnswer: answer.answer,
          correctAnswer: answer.question.correct_answer,
          isCorrect: answer.is_correct,
          points: answer.points,
          explanation: answer.question.explanation
        })),
        summary: {
          totalQuestions: test.questions.length,
          correctAnswers: gradedAnswers.filter(a => a.is_correct === true).length,
          incorrectAnswers: gradedAnswers.filter(a => a.is_correct === false).length,
          needsGrading: gradedAnswers.filter(a => a.is_correct === null).length
        }
      }

      res.status(200).json({
        message: 'Test submitted successfully',
        results
      })

    } catch (error) {
      res.status(500).json({ error: 'Failed to submit test' })
    }
  } else {
    res.setHeader('Allow', ['POST'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

// Apply authentication to all requests
export default withAuth(handler)