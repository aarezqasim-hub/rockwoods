import type { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '@/src/integrations/supabase/client'
import { profileOps } from '@/src/lib/db-operations'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const token = authHeader.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return res.status(401).json({ error: 'Invalid token' })
    }

    const existingProfile = await profileOps.findByUserId(user.id)
    
    if (existingProfile) {
      return res.status(200).json({ profile: existingProfile })
    }

    const newProfile = await profileOps.create({
      user_id: user.id,
      first_name: user.email?.split('@')[0] || 'Student',
      last_name: '',
      role: 'STUDENT'
    })

    res.status(201).json({ profile: newProfile })
  } catch (error: any) {
    console.error('Complete signup error:', error)
    res.status(500).json({ error: error.message })
  }
}
