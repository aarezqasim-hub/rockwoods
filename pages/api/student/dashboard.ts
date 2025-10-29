import type { NextApiResponse } from 'next'
import { enrollmentOps } from '@/src/lib/db-operations'
import { withRole, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    const maxRetries = 3
    let retryCount = 0

    while (retryCount < maxRetries) {
      try {
        // Use authenticated user's ID instead of query parameter
        const userId = req.user.id

        // Verify user is accessing their own data
        if (req.user.profile.role !== 'STUDENT') {
          return res.status(403).json({
            error: 'Access denied',
            message: 'Only students can access student dashboard'
          })
        }

        const enrollment = await enrollmentOps.findByStudent(userId)

        if (!enrollment) {
          // Return empty state for unenrolled students instead of error
          return res.status(200).json({
            message: 'Student not enrolled in any sections yet',
            enrolled: false,
            section: null,
            assignments: []
          })
        }

        res.status(200).json({
          ...enrollment,
          enrolled: true
        })
        return // Success, exit function

      } catch (error) {
        retryCount++
        console.error(`Student dashboard fetch attempt ${retryCount} failed:`, error)

        if (retryCount >= maxRetries) {
          console.error('Max retries reached for student dashboard')
          return res.status(500).json({
            error: 'Database connection failed',
            message: 'Unable to fetch dashboard data after multiple attempts'
          })
        }

        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 100))
      }
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

export default withRole(['STUDENT'])(handler)