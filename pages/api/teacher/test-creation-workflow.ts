import type { NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withRole, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
    return
  }

  const teacherId = req.user.id

  try {
    const [assignments, questions] = await Promise.all([
      prisma.assignment.findMany({
        where: {
          teacher_id: teacherId
        },
        include: {
          class: true,
          section: true
        },
        orderBy: {
          subject_name: 'asc'
        }
      }),
      
      prisma.question.findMany({
        where: {
          created_by: teacherId
        },
        orderBy: {
          created_at: 'desc'
        }
      })
    ])

    res.status(200).json({
      assignments,
      questions
    })
  } catch (error) {
    console.error('Test creation workflow error:', error)
    res.status(500).json({ error: 'Failed to fetch test creation data' })
  }
}

export default withRole(['TEACHER'])(handler)