import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  const { role } = req.query

  if (!role || typeof role !== 'string') {
    return res.status(400).json({ error: 'Role parameter is required' })
  }

  if (!['STUDENT', 'TEACHER', 'ADMIN'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' })
  }

  try {
    const profiles = await prisma.profile.findMany({
      where: {
        role: role as any
      },
      select: {
        id: true,
        user_id: true,
        first_name: true,
        last_name: true,
        role: true,
        created_at: true
      },
      orderBy: {
        first_name: 'asc'
      }
    })

    res.status(200).json(profiles)
  } catch (error) {
    console.error('Error fetching profiles by role:', error)
    res.status(500).json({ error: 'Failed to fetch profiles' })
  }
}