import type { NextApiRequest, NextApiResponse } from 'next'
import { teacherOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const { attemptId, teacherId } = req.query

      if (!attemptId || !teacherId) {
        return res.status(400).json({ error: 'Attempt ID and Teacher ID required' })
      }

      const attemptDetails = await teacherOps.getAttemptDetails(
        attemptId as string, 
        teacherId as string
      )
      
      if (!attemptDetails) {
        return res.status(404).json({ error: 'Attempt not found' })
      }

      res.status(200).json(attemptDetails)
    } catch (error) {
      console.error('Error fetching attempt details:', error)
      res.status(500).json({ error: 'Failed to fetch attempt details' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}