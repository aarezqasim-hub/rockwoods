import type { NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { questionId } = req.query
  const currentUser = req.user

  if (req.method === 'GET') {
    try {
      const question = await prisma.question.findUnique({
        where: { id: questionId as string },
        select: {
          id: true,
          text: true,
          type: true,
          options: true,
          correct_answer: true,
          points: true,
          tags: true,
          difficulty: true,
          explanation: true,
          created_by: true,
          created_at: true,
          updated_at: true
        }
      })

      if (!question) {
        return res.status(404).json({
          error: 'Question not found',
          message: 'The specified question does not exist'
        })
      }

      // SECURITY: Users can only view their own questions or if they're admin
      if (question.created_by !== currentUser.id && currentUser.profile.role !== 'ADMIN') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You can only view questions you created'
        })
      }

      res.status(200).json(question)
    } catch (error: any) {
      console.error('Question fetch error:', error)
      res.status(500).json({
        error: 'Failed to fetch question',
        message: error.message || 'Internal server error'
      })
    }
  } else if (req.method === 'PUT') {
    try {
      // SECURITY: Verify question ownership before allowing updates
      const existingQuestion = await prisma.question.findUnique({
        where: { id: questionId as string },
        select: {
          id: true,
          created_by: true
        }
      })

      if (!existingQuestion) {
        return res.status(404).json({
          error: 'Question not found',
          message: 'The specified question does not exist'
        })
      }

      // CRITICAL SECURITY: Only question creators or admins can update questions
      if (existingQuestion.created_by !== currentUser.id && currentUser.profile.role !== 'ADMIN') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You can only update questions you created'
        })
      }

      // Prevent changing the creator
      const updateData = { ...req.body }
      delete updateData.created_by
      delete updateData.id

      // Validate required fields if provided
      if (updateData.points !== undefined && (typeof updateData.points !== 'number' || updateData.points < 0)) {
        return res.status(400).json({
          error: 'Invalid points value',
          message: 'Points must be a non-negative number'
        })
      }

      const question = await prisma.question.update({
        where: { id: questionId as string },
        data: updateData
      })

      res.status(200).json({
        message: 'Question updated successfully',
        question
      })
    } catch (error: any) {
      console.error('Question update error:', error)
      res.status(500).json({
        error: 'Failed to update question',
        message: error.message || 'Internal server error'
      })
    }
  } else if (req.method === 'DELETE') {
    try {
      // SECURITY: Verify question ownership before allowing deletion
      const existingQuestion = await prisma.question.findUnique({
        where: { id: questionId as string },
        select: {
          id: true,
          created_by: true,
          text: true
        }
      })

      if (!existingQuestion) {
        return res.status(404).json({
          error: 'Question not found',
          message: 'The specified question does not exist'
        })
      }

      // CRITICAL SECURITY: Only question creators or admins can delete questions
      if (existingQuestion.created_by !== currentUser.id && currentUser.profile.role !== 'ADMIN') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You can only delete questions you created'
        })
      }

      // Check if question is used in any tests before deletion
      const testUsage = await prisma.testQuestion.findFirst({
        where: { question_id: questionId as string },
        include: {
          test: {
            select: {
              title: true,
              status: true
            }
          }
        }
      })

      if (testUsage) {
        return res.status(400).json({
          error: 'Cannot delete question',
          message: `Question is used in test "${testUsage.test.title}". Remove it from all tests before deletion.`
        })
      }

      await prisma.question.delete({
        where: { id: questionId as string }
      })

      res.status(200).json({
        message: 'Question deleted successfully'
      })
    } catch (error: any) {
      console.error('Question deletion error:', error)
      res.status(500).json({
        error: 'Failed to delete question',
        message: error.message || 'Internal server error'
      })
    }
  } else {
    res.setHeader('Allow', ['GET', 'PUT', 'DELETE'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

// Apply authentication to all requests
export default withAuth(handler)