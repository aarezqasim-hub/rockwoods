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
    const [questions, assignments] = await Promise.all([
      prisma.question.findMany({
        where: {
          created_by: teacherId
        },
        orderBy: {
          created_at: 'desc'
        }
      }),
      
      prisma.assignment.findMany({
        where: {
          teacher_id: teacherId
        },
        include: {
          section: true
        },
        orderBy: {
          subject_name: 'asc'
        }
      })
    ])

    res.status(200).json({
      questions,
      assignments
    })
  } catch (error) {
    console.error('Question bank workflow error:', error)
    res.status(500).json({ error: 'Failed to fetch question bank data' })
  }
}

export default withRole(['TEACHER'])(handler)