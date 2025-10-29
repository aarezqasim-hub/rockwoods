import type { NextApiResponse } from 'next'
import { profileOps } from '@/src/lib/db-operations'
import { withRole, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    try {
      // Only allow admins to create profiles
      if (req.user.profile.role !== 'ADMIN') {
        return res.status(403).json({
          error: 'Access denied',
          message: 'Only administrators can create profiles'
        })
      }

      // Validate required fields
      const { user_id, first_name, last_name, role } = req.body
      
      if (!user_id || !first_name || !last_name || !role) {
        return res.status(400).json({
          error: 'Missing required fields',
          message: 'user_id, first_name, last_name, and role are required'
        })
      }

      // Validate role
      const validRoles = ['STUDENT', 'TEACHER', 'ADMIN']
      if (!validRoles.includes(role)) {
        return res.status(400).json({
          error: 'Invalid role',
          message: `Role must be one of: ${validRoles.join(', ')}`
        })
      }

      const profile = await profileOps.create(req.body)
      res.status(201).json(profile)
    } catch (error) {
      console.error('Error creating profile:', error)
      res.status(500).json({ error: 'Failed to create profile' })
    }
  } else {
    res.setHeader('Allow', ['POST'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

export default withRole(['ADMIN'])(handler)