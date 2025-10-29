import type { NextApiResponse } from 'next'
import { testOps } from '@/src/lib/db-operations'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { prisma } from '@/src/lib/prisma'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { testId } = req.query
  const currentUser = req.user

  if (req.method === 'PUT') {
    try {
      // SECURITY: Verify test ownership before allowing publish
      const test = await prisma.test.findUnique({
        where: { id: testId as string },
        select: {
          id: true,
          created_by: true,
          status: true,
          title: true
        }
      })

      if (!test) {
        return res.status(404).json({
          error: 'Test not found',
          message: 'The specified test does not exist'
        })
      }

      // CRITICAL SECURITY: Only test creators can publish their tests
      if (test.created_by !== currentUser.id) {
        return res.status(403).json({
          error: 'Access denied',
          message: 'You can only publish tests that you created'
        })
      }

      // Prevent republishing already published tests
      if (test.status === 'PUBLISHED') {
        return res.status(400).json({
          error: 'Test already published',
          message: 'This test has already been published'
        })
      }

      // Verify test has questions before publishing
      const questionCount = await prisma.testQuestion.count({
        where: { test_id: testId as string }
      })

      if (questionCount === 0) {
        return res.status(400).json({
          error: 'Cannot publish empty test',
          message: 'Test must have at least one question before publishing'
        })
      }

      const publishedTest = await testOps.publish(testId as string)
      res.status(200).json({
        message: 'Test published successfully',
        test: publishedTest
      })
    } catch (error: any) {
      console.error('Test publish error:', error)
      res.status(500).json({
        error: 'Failed to publish test',
        message: error.message || 'Internal server error'
      })
    }
  } else {
    res.setHeader('Allow', ['PUT'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

// Apply authentication to all requests
export default withAuth(handler)