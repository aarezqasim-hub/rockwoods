import type { NextApiResponse } from 'next'
import { testOps } from '@/src/lib/db-operations'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'

async function handler(req: AuthenticatedRequest, res: NextApiResponse) {
  const { testId } = req.query

  if (req.method === 'POST') {
    try {
      const questions = req.body.questions || req.body
      await testOps.addQuestions(testId as string, questions)
      res.status(201).json({ message: 'Questions added to test' })
    } catch (error: any) {
      console.error('Add questions error:', error)
      res.status(500).json({ error: 'Failed to add questions to test', details: error.message })
    }
  } else {
    res.setHeader('Allow', ['POST'])
    res.status(405).end(`Method ${req.method} Not Allowed`)
  }
}

export default withAuth(handler)