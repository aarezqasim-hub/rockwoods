import type { NextApiRequest, NextApiResponse } from 'next'
import { questionOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const { assignmentId } = req.query

      if (!assignmentId || typeof assignmentId !== 'string') {
        return res.status(400).json({ error: 'Assignment ID is required' })
      }

      const questions = await questionOps.findByAssignment(assignmentId)
      res.status(200).json(questions)
    } catch (error) {
      console.error('Error fetching questions by assignment:', error)
      res.status(500).json({ error: 'Failed to fetch questions' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}