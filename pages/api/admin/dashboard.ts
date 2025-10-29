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
    // Parallel queries for dashboard data
    const [
      totalUsers,
      totalClasses,
      totalSections,
      totalAssignments,
      totalEnrollments,
      usersByRole,
      recentActivity
    ] = await Promise.all([
      // Total users count
      prisma.profile.count(),
      
      // Total classes count
      prisma.class.count(),
      
      // Total sections count
      prisma.section.count(),
      
      // Total assignments count
      prisma.assignment.count(),
      
      // Total enrollments count
      prisma.enrollment.count(),
      
      // Users by role
      prisma.profile.groupBy({
        by: ['role'],
        _count: {
          role: true
        }
      }),
      
      // Recent enrollments (last 7 days)
      prisma.enrollment.count({
        where: {
          enrolled_at: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      })
    ])

    // Transform user role data
    const roleStats = usersByRole.reduce((acc, item) => {
      acc[item.role] = item._count.role
      return acc
    }, {} as Record<string, number>)

    const dashboardData = {
      stats: {
        totalUsers,
        totalClasses,
        totalSections,
        totalAssignments,
        totalEnrollments,
        recentEnrollments: recentActivity
      },
      userDistribution: {
        students: roleStats.STUDENT || 0,
        teachers: roleStats.TEACHER || 0,
        admins: roleStats.ADMIN || 0
      }
    }

    res.status(200).json(dashboardData)
  } catch (error) {
    console.error('Admin dashboard error:', error)
    res.status(500).json({ error: 'Failed to fetch dashboard data' })
  }
}

export default withAuth(handler)