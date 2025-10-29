import type { NextApiRequest, NextApiResponse } from 'next'
import { sectionOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const sections = await sectionOps.findAll()
      res.status(200).json(sections)
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch sections' })
    }
  } else if (req.method === 'POST') {
    try {
      const section = await sectionOps.create(req.body)
      res.status(201).json(section)
    } catch (error) {
      console.error('Error creating section:', error)
      res.status(500).json({ error: 'Failed to create section' })
    }
  } else {
    res.setHeader('Allow', ['GET', 'POST'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}