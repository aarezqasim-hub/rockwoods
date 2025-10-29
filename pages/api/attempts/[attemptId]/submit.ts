import type { NextApiResponse } from 'next'
import { attemptOps } from '@/src/lib/db-operations'
import { prisma } from '@/src/lib/prisma'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { withFullValidation, ValidatedRequest, sendSuccess, sendError } from '@/src/lib/validation-middleware'
import { SubmitTestSchema, AttemptIdParamSchema, SubmitTestInput } from '@/src/lib/validation'

async function handler(req: ValidatedRequest<SubmitTestInput, { attemptId: string }> & AuthenticatedRequest, res: NextApiResponse) {
  try {
    const { attemptId } = req.validatedQuery!
    const { answers, timeSpent } = req.validatedBody!
    
    // Verify attempt exists and belongs to the user
    const attempt = await prisma.testAttempt.findUnique({
      where: { id: attemptId },
      include: { student: true }
    })
    
    if (!attempt) {
      return sendError(res, 'Attempt not found', 404)
    }
    
    if (attempt.student_id !== req.user.id) {
      return sendError(res, 'Can only submit your own attempts', 403)
    }
    
    if (attempt.status !== 'IN_PROGRESS') {
      return sendError(res, 'Attempt already submitted', 403)
    }
    
    // Submit the attempt with validated data - ensure required fields are present
    const validatedAnswers = answers.map(answer => ({
      question_id: answer.question_id!,
      answer: answer.answer || ''
    }))
    
    const updatedAttempt = await attemptOps.submit(attemptId, validatedAnswers, timeSpent)
    sendSuccess(res, updatedAttempt, 'Test submitted successfully')
  } catch (error: any) {
    console.error('Submit attempt error:', error)
    sendError(res, error.message || 'Failed to submit test attempt', 500)
  }
}

// Combine auth and validation middleware
const validatedHandler = withFullValidation(
  SubmitTestSchema,
  AttemptIdParamSchema,
  handler,
  true // sanitize input
)

export default withAuth(validatedHandler)