import type { NextApiRequest, NextApiResponse } from 'next'
import { questionOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { creatorId } = req.query

  if (req.method === 'GET') {
    try {
      const questions = await questionOps.findByCreator(creatorId as string)
      res.status(200).json(questions)
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch questions' })
    }
  } else {
    res.setHeader('Allow', ['GET'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}