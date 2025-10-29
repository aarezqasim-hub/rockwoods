import type { NextApiResponse } from 'next'
import { teacherOps } from '@/src/lib/db-operations'
import { withRole, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      // Use authenticated user's ID
      const teacherId = req.user.id

      // Verify user is a teacher
      if (req.user.profile.role !== 'TEACHER') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'Only teachers can access teacher dashboard'
        })
      }

      // Fetch optimized dashboard data with parallel queries
      const [tests, pendingGradesCount] = await Promise.all([
        teacherOps.getTeacherTests(teacherId),
        teacherOps.getPendingGradesCount(teacherId)
      ])

      // Calculate active tests count
      const activeTests = (tests as any[]).filter(t => t.status === 'PUBLISHED').length

      // Format tests with grade information
      const formattedTests = (tests as any[]).map(test => ({
        id: test.id,
        title: test.title,
        duration: test.duration,
        status: test.status,
        created_at: test.created_at,
        subject: test.assignment.subject_name,
        section: test.assignment.section.name,
        grade: test.assignment.section.grade,
        totalAttempts: test._count?.attempts || 0
      }))

      const dashboardData = {
        tests: formattedTests,
        stats: {
          activeTests,
          pendingGrades: pendingGradesCount
        }
      }

      res.status(200).json(dashboardData)
    } catch (error) {
      console.error('Error fetching teacher dashboard data:', error)
      res.status(500).json({ error: 'Failed to fetch dashboard data' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

export default withRole(['TEACHER'])(handler)