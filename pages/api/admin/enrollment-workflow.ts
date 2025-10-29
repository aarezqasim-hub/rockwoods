import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
    return
  }

  if (req.user.profile.role !== 'ADMIN') {
    res.status(403).json({ error: 'Admin access required' })
    return
  }

  try {
    const [sections, students, enrollments] = await Promise.all([
      prisma.section.findMany({
        include: {
          class: true
        },
        orderBy: {
          name: 'asc'
        }
      }),
      
      prisma.profile.findMany({
        where: {
          role: 'STUDENT'
        },
        select: {
          id: true,
          user_id: true,
          first_name: true,
          last_name: true,
          role: true
        },
        orderBy: {
          first_name: 'asc'
        }
      }),
      
      prisma.enrollment.findMany({
        include: {
          section: {
            include: {
              class: true
            }
          },
          student: true
        }
      })
    ])

    res.status(200).json({
      sections,
      students,
      enrollments
    })
  } catch (error) {
    console.error('Enrollment workflow data error:', error)
    res.status(500).json({ error: 'Failed to fetch enrollment workflow data' })
  }
}

export default withAuth(handler)