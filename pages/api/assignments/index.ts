import type { NextApiRequest, NextApiResponse } from 'next'
import { assignmentOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const assignments = await assignmentOps.findAll()
      res.status(200).json(assignments)
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch assignments' })
    }
  } else if (req.method === 'POST') {
    try {
      const assignment = await assignmentOps.create(req.body)
      res.status(201).json(assignment)
    } catch (error) {
      res.status(500).json({ error: 'Failed to create assignment' })
    }
  } else {
    res.setHeader('Allow', ['GET', 'POST'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}