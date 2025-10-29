import type { NextApiRequest, NextApiResponse } from 'next'
import { assignmentOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { teacherId } = req.query

  if (req.method === 'GET') {
    try {
      const assignments = await assignmentOps.findByTeacher(teacherId as string)
      res.status(200).json(assignments)
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch teacher assignments' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}