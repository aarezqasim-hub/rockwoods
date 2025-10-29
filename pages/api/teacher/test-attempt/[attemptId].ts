import { NextApiRequest, NextApiResponse } from 'next'
import { supabaseServer } from '@/src/lib/supabase-server'
import { teacherOps } from '@/src/lib/db-operations'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const token = authHeader.substring(7)
  const { data: { user }, error: authError } = await supabaseServer.auth.getUser(token)

  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' })
  }

  const { attemptId } = req.query
  if (!attemptId || typeof attemptId !== 'string') {
    return res.status(400).json({ error: 'Invalid attemptId' })
  }

  try {
    // Placeholder for fetching attempt details, including verification of ownership
    // via test.assignment.teacher.user_id matching user.id
    const details = await teacherOps.getAttemptDetails(attemptId, user.id)
    if (!details) {
      return res.status(404).json({ error: 'Attempt not found or access denied' })
    }

    // Expected structure: { attempt: { id, total_score, timeSpent, status }, student: { name }, test: { title }, questionDetails: [{ question: { text, options, correct_answer, points }, answer: { chosen, is_correct, earned_points } }] }
    return res.status(200).json(details)
  } catch (error) {
    console.error('Error fetching attempt details:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}