import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { attemptId } = req.query

  if (req.method === 'PUT') {
    try {
      const { answers } = req.body

      const attempt = await prisma.testAttempt.update({
        where: { id: attemptId as string },
        data: { 
          answers: answers,
          updated_at: new Date()
        }
      })

      res.status(200).json(attempt)
    } catch (error) {
      res.status(500).json({ error: 'Failed to update answers' })
    }
  } else {
    res.setHeader('Allow', ['PUT'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}