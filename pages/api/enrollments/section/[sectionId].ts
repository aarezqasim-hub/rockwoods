import type { NextApiRequest, NextApiResponse } from 'next'
import { enrollmentOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { sectionId } = req.query

  if (req.method === 'GET') {
    try {
      const enrollments = await enrollmentOps.findBySection(sectionId as string)
      res.status(200).json(enrollments)
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch section enrollments' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}