import type { NextApiResponse } from 'next'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { prisma } from '@/src/lib/prisma'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { enrollmentId } = req.query
  const currentUser = req.user

  if (req.method === 'DELETE') {
    try {
      // Only admins can delete enrollments
      if (currentUser.profile.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Access denied. Only administrators can delete enrollments.' })
      }

      // Check if enrollment exists
      const enrollment = await prisma.enrollment.findUnique({
        where: { id: enrollmentId as string }
      })

      if (!enrollment) {
        return res.status(404).json({ error: 'Enrollment not found' })
      }

      // Delete the enrollment
      await prisma.enrollment.delete({
        where: { id: enrollmentId as string }
      })

      res.status(200).json({ message: 'Student unenrolled successfully' })
    } catch (error: any) {
      console.error('Unenroll error:', error)
      res.status(500).json({ error: 'Failed to unenroll student' })
    }
  } else {
    res.setHeader('Allow', ['DELETE'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

export default withAuth(handler)
