import type { NextApiRequest, NextApiResponse } from 'next'
import { teacherOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const { teacherId } = req.query

      if (!teacherId) {
        return res.status(400).json({ error: 'Teacher ID required' })
      }

      const pendingAttempts = await teacherOps.getPendingGrading(teacherId as string)
      res.status(200).json(pendingAttempts)
    } catch (error) {
      console.error('Error fetching pending grading:', error)
      res.status(500).json({ error: 'Failed to fetch pending grading' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}