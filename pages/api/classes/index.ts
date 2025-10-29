import type { NextApiRequest, NextApiResponse } from 'next'
import { classOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const classes = await classOps.findAll()
      res.status(200).json(classes)
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch classes' })
    }
  } else if (req.method === 'POST') {
    try {
      const newClass = await classOps.create(req.body)
      res.status(201).json(newClass)
    } catch (error) {
      res.status(500).json({ error: 'Failed to create class' })
    }
  } else {
    res.setHeader('Allow', ['GET', 'POST'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}