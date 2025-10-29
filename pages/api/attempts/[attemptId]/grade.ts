import type { NextApiResponse } from 'next'
import { attemptOps } from '@/src/lib/db-operations'
import { withAuth, withRole, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { prisma } from '@/src/lib/prisma'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'PUT') {
    try {
      const { attemptId } = req.query
      const { answerGrades } = req.body
      const currentUser = req.user

      if (!attemptId || !answerGrades) {
        return res.status(400).json({
          error: 'Missing required fields',
          message: 'attemptId and answerGrades are required'
        })
      }

      // SECURITY: Verify the attempt exists and user has permission to grade it
      const attempt = await prisma.testAttempt.findFirst({
        where: { id: attemptId as string },
        include: {
          test: {
            include: {
              assignment: {
                select: {
                  teacher_id: true,
                  subject_name: true
                }
              }
            }
          },
          student: {
            select: {
              first_name: true,
              last_name: true
            }
          }
        }
      })

      if (!attempt) {
        return res.status(404).json({
          error: 'Attempt not found',
          message: 'The specified test attempt does not exist'
        })
      }

      // CRITICAL SECURITY: Only the assigned teacher or admins can grade attempts
      const isAssignedTeacher = attempt.test.assignment.teacher_id === currentUser.id
      const isAdmin = currentUser.profile.role === 'ADMIN'

      if (!isAssignedTeacher && !isAdmin) {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You can only grade attempts for tests you created or if you are an administrator'
        })
      }

      // Verify attempt is in a gradeable state
      if (attempt.status !== 'SUBMITTED') {
        return res.status(400).json({
          error: 'Cannot grade attempt',
          message: `Attempt must be submitted before grading. Current status: ${attempt.status}`
        })
      }

      // Validate answerGrades structure and point limits
      if (!Array.isArray(answerGrades)) {
        return res.status(400).json({
          error: 'Invalid answerGrades format',
          message: 'answerGrades must be an array'
        })
      }

      // Get test questions to validate point limits
      const testQuestions = await prisma.testQuestion.findMany({
        where: { test_id: attempt.test_id },
        select: { question_id: true, points: true }
      })
      const maxPointsMap = new Map(testQuestions.map(tq => [tq.question_id, tq.points]))

      for (const grade of answerGrades) {
        if (!grade.question_id || typeof grade.points !== 'number' || grade.points < 0) {
          return res.status(400).json({
            error: 'Invalid grade data',
            message: 'Each grade must have question_id and non-negative points'
          })
        }
        
        const maxPoints = maxPointsMap.get(grade.question_id)
        if (maxPoints && grade.points > maxPoints) {
          return res.status(400).json({
            error: 'Points exceed maximum',
            message: `Points for question ${grade.question_id} cannot exceed ${maxPoints}`
          })
        }
      }

      const result = await attemptOps.grade(
        attemptId as string,
        currentUser.id, // Use authenticated user's ID
        answerGrades
      )

      res.status(200).json({
        message: 'Attempt graded successfully',
        result
      })
    } catch (error: any) {
      console.error('Error grading attempt:', error)
      res.status(500).json({
        error: 'Failed to grade attempt',
        message: error.message || 'Internal server error'
      })
    }
  } else {
    res.setHeader('Allow', ['PUT'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

// Apply authentication and role-based access control (teachers and admins only)
export default withRole(['TEACHER', 'ADMIN'])(handler)