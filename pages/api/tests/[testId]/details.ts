import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { testId } = req.query

  if (req.method === 'GET') {
    try {
      const currentUser = req.user
      const userId = currentUser.id

      // AUTHORIZATION: Only students can view test details
      if (currentUser.profile.role !== 'STUDENT') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'Only students can view test details'
        })
      }

      // Get test with questions and check if user has access
      const test = await prisma.test.findUnique({
        where: { id: testId as string },
        include: {
          assignment: {
            include: {
              teacher: {
                select: {
                  first_name: true,
                  last_name: true
                }
              },
              section: {
                include: {
                  enrollments: {
                    where: { student_id: userId },
                    select: { id: true }
                  }
                }
              }
            }
          },
          questions: {
            include: {
              question: {
                select: {
                  id: true,
                  text: true,
                  type: true,
                  options: true,
                  points: true,
                  explanation: true
                }
              }
            },
            orderBy: { order_index: 'asc' }
          },
          attempts: {
            where: { student_id: userId },
            select: {
              id: true,
              status: true,
              started_at: true,
              submitted_at: true,
              total_score: true,
              answers: {
                select: {
                  question_id: true,
                  answer: true
                }
              }
            }
          }
        }
      })

      if (!test) {
        return res.status(404).json({ error: 'Test not found' })
      }

      // Check if user is enrolled in the section
      const isEnrolled = test.assignment.section.enrollments.length > 0
      if (!isEnrolled) {
        return res.status(403).json({ error: 'You are not enrolled in this class' })
      }

      // Check if test is published
      if (test.status !== 'PUBLISHED') {
        return res.status(403).json({ error: 'Test is not available' })
      }

      // Check time window
      const now = new Date()
      if (test.window_start && now < new Date(test.window_start)) {
        return res.status(403).json({ error: 'Test has not started yet' })
      }
      if (test.window_end && now > new Date(test.window_end)) {
        return res.status(403).json({ error: 'Test has expired' })
      }

      // Format response
      const response = {
        id: test.id,
        title: test.title,
        description: test.description,
        duration: test.duration,
        settings: test.settings,
        window_start: test.window_start,
        window_end: test.window_end,
        questions: test.questions.map(tq => ({
          id: tq.question.id,
          text: tq.question.text,
          type: tq.question.type,
          options: tq.question.options,
          points: tq.points,
          order_index: tq.order_index
          // correct_answer is NEVER sent to students
        })),
        previousAttempt: test.attempts[0] || null,
        teacher: {
          first_name: test.assignment.teacher?.first_name || 'Unknown',
          last_name: test.assignment.teacher?.last_name || 'Teacher'
        },
        subject: test.assignment.subject_name,
        section: test.assignment.section.name,
        grade: test.assignment.section.grade
      }

      res.status(200).json(response)
    } catch (error) {
      console.error('Error fetching test details:', error)
      res.status(500).json({ error: 'Failed to fetch test details' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

// Apply authentication to all requests
export default withAuth(handler)