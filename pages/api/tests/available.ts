import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'

import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const userId = req.user.id

      // OPTIMIZED: Single query with all necessary joins to eliminate N+1 problem
      const availableTestsData = await prisma.test.findMany({
        where: {
          status: 'PUBLISHED',
          assignment: {
            section: {
              enrollments: {
                some: {
                  student_id: userId
                }
              }
            }
          }
        },
        select: {
          id: true,
          title: true,
          description: true,
          duration: true,
          created_at: true,
          creator: {
            select: {
              first_name: true,
              last_name: true
            }
          },
          assignment: {
            select: {
              subject_name: true,
              section: {
                select: {
                  name: true,
                  grade: true
                }
              }
            }
          },
          attempts: {
            where: {
              student_id: userId
            },
            select: {
              id: true,
              status: true,
              total_score: true,
              submitted_at: true
            }
          },
          questions: {
            select: {
              points: true
            }
          }
        },
        orderBy: {
          created_at: 'desc'
        },
        take: 3
      })

      // Build response efficiently with pre-loaded data
      const availableTests = availableTestsData.map(test => {
        const attempt = test.attempts[0] // Only one attempt per student per test
        const maxScore = test.questions.reduce((sum, q) => sum + q.points, 0) || 1

        return {
          id: test.id,
          title: test.title,
          description: test.description,
          duration: test.duration,
          created_at: test.created_at,
          teacher: test.creator,
          subject: test.assignment.subject_name,
          section: test.assignment.section.name,
          class: test.assignment.section.grade,
          status: attempt ? attempt.status : 'NOT_STARTED',
          score: attempt ? attempt.total_score : null,
          scorePercentage: attempt && attempt.status === 'GRADED' ? Math.round((attempt.total_score / maxScore) * 100) : null,
          submitted_at: attempt ? attempt.submitted_at : null,
          attempt_id: attempt ? attempt.id : null
        }
      })

      res.status(200).json(availableTests)
    } catch (error) {
      console.error('Error fetching available tests:', error)
      res.status(500).json({ error: 'Failed to fetch available tests' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

export default withAuth(handler)