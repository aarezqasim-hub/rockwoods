import type { NextApiRequest, NextApiResponse } from 'next'
import { profileOps } from '@/src/lib/db-operations'
import { supabase } from '@/src/integrations/supabase/client'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  try {
    // Get the user from the Authorization header
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' })
    }

    const token = authHeader.split(' ')[1]
    
    // Verify the token with Supabase
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return res.status(401).json({ error: 'Invalid token' })
    }

    // Check if profile already exists
    try {
      const existingProfile = await profileOps.findByUserId(user.id)
      if (existingProfile) {
        return res.status(200).json(existingProfile)
      }
    } catch (error) {
      // Profile doesn't exist, continue with creation
    }

    // Extract user data for profile creation
    const { user_id, first_name, last_name, role } = req.body

    // Validate that the user_id matches the authenticated user
    if (user_id !== user.id) {
      return res.status(403).json({ error: 'Cannot create profile for different user' })
    }

    // Validate required fields
    if (!user_id || !first_name || !last_name) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'user_id, first_name, and last_name are required'
      })
    }

    // Default to STUDENT role if not provided or invalid
    const validRoles = ['STUDENT', 'TEACHER', 'ADMIN']
    const profileRole = validRoles.includes(role) ? role : 'STUDENT'

    const profile = await profileOps.create({
      user_id,
      first_name,
      last_name,
      role: profileRole
    })

    res.status(201).json(profile)
  } catch (error) {
    console.error('Error creating profile:', error)
    res.status(500).json({ error: 'Failed to create profile' })
  }
}