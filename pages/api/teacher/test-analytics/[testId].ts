import type { NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { withRole, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
    return
  }

  const { testId } = req.query
  const teacherId = req.user.id

  try {
    const [test, attempts, questions] = await Promise.all([
      prisma.test.findFirst({
        where: {
          id: testId as string,
          created_by: teacherId
        },
        include: {
          assignment: {
            include: {
              section: true,
              class: true
            }
          }
        }
      }),
      
      prisma.testAttempt.findMany({
        where: {
          test_id: testId as string,
          status: 'GRADED'
        },
        include: {
          student: true,
          answers: {
            include: {
              question: true
            }
          }
        }
      }),
      
      prisma.testQuestion.findMany({
        where: {
          test_id: testId as string
        },
        include: {
          question: true
        }
      })
    ])

    if (!test) {
      res.status(404).json({ error: 'Test not found' })
      return
    }

    // Calculate total possible points for the test
    const totalPossiblePoints = questions.reduce((sum, tq) => sum + tq.points, 0)

    // Calculate analytics with percentage scores
    const totalAttempts = attempts.length
    const attemptPercentages = attempts.map(attempt => 
      totalPossiblePoints > 0 ? Math.round((attempt.total_score / totalPossiblePoints) * 100) : 0
    )
    
    const averageScore = totalAttempts > 0 
      ? Math.round(attemptPercentages.reduce((sum, score) => sum + score, 0) / totalAttempts)
      : 0
    
    const averageTime = totalAttempts > 0
      ? Math.round(attempts.reduce((sum, attempt) => sum + (attempt.time_spent || 0), 0) / totalAttempts)
      : 0

    // Score distribution using percentages
    const scoreRanges = [
      { range: '90-100%', min: 90, max: 100 },
      { range: '80-89%', min: 80, max: 89 },
      { range: '70-79%', min: 70, max: 79 },
      { range: '60-69%', min: 60, max: 69 },
      { range: '0-59%', min: 0, max: 59 }
    ]

    const scoreDistribution = scoreRanges.map(range => {
      const count = attemptPercentages.filter(percentage => 
        percentage >= range.min && percentage <= range.max
      ).length
      return {
        range: range.range,
        count,
        percentage: totalAttempts > 0 ? Math.round((count / totalAttempts) * 100) : 0
      }
    })

    // Student results with percentage scores
    const studentResults = attempts.map((attempt, index) => ({
      id: attempt.id,
      studentName: `${attempt.student.first_name} ${attempt.student.last_name}`,
      score: attemptPercentages[index],
      timeSpent: attempt.time_spent || 0,
      submittedAt: attempt.submitted_at,
      status: attempt.status
    }))

    const analytics = {
      testId: test.id,
      testTitle: test.title,
      totalAttempts,
      averageScore,
      completionRate: 100, // All fetched attempts are completed
      averageTime,
      scoreDistribution,
      studentResults
    }

    res.status(200).json(analytics)
  } catch (error) {
    console.error('Test analytics error:', error)
    res.status(500).json({ error: 'Failed to fetch test analytics' })
  }
}

export default withRole(['TEACHER'])(handler)