import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { testId } = req.query

  if (req.method === 'GET') {
    try {
      // Get test with questions
      const test = await prisma.test.findUnique({
        where: { id: testId as string },
        include: {
          questions: {
            include: {
              question: true
            },
            orderBy: {
              order_index: 'asc'
            }
          },
          assignment: {
            include: {
              section: true
            }
          }
        }
      })

      if (!test) {
        return res.status(404).json({ error: 'Test not found' })
      }

      if (test.status !== 'PUBLISHED') {
        return res.status(403).json({ error: 'Test is not published' })
      }

      // AUTHORIZATION: Check if student is enrolled in the class
      const currentUser = req.user
      if (currentUser.profile.role !== 'STUDENT') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'Only students can take tests'
        })
      }

      // Check if student is enrolled in the section associated with this test's assignment
      const enrollment = await prisma.enrollment.findFirst({
        where: {
          student_id: currentUser.id,
          section_id: test.assignment.section_id
        }
      })

      if (!enrollment) {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You are not enrolled in this class section'
        })
      }

      // Format the response - NEVER include correct_answer for security
      const testData = {
        id: test.id,
        title: test.title,
        description: test.description,
        duration: test.duration,
        settings: test.settings as any,
        questions: test.questions.map(tq => ({
          id: tq.question.id,
          text: tq.question.text,
          options: tq.question.options as string[],
          points: tq.points,
          order_index: tq.order_index,
          type: tq.question.type
          // correct_answer is NEVER sent to students
        }))
      }

      res.status(200).json(testData)
    } catch (error) {
      console.error('Error fetching test:', error)
      res.status(500).json({ error: 'Failed to fetch test' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

// Apply authentication to all requests
export default withAuth(handler)