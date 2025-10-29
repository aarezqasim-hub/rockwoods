import type { NextApiResponse } from 'next'
import { questionOps } from '@/src/lib/db-operations'
import { withSecureValidation, ValidatedRequest, sendSuccess, sendError } from '@/src/lib/validation-middleware'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { CreateQuestionSchema, CreateQuestionInput } from '@/src/lib/validation'

async function handler(req: ValidatedRequest<CreateQuestionInput> & AuthenticatedRequest, res: NextApiResponse) {
  try {
    const body = req.validatedBody!
    
    // Single question creation - ensure all required fields are present
    const questionData = {
      text: body.text!,
      type: body.type!,
      options: body.options || null,
      correct_answer: body.correct_answer!,
      points: body.points!,
      tags: body.tags || [],
      assignment_id: body.assignment_id!,
      created_by: body.created_by!
    }
    const question = await questionOps.create(questionData)
    sendSuccess(res, question, 'Question created successfully', 201)
  } catch (error: any) {
    console.error('Question creation error:', error)
    sendError(res, error.message || 'Failed to create questions', 500)
  }
}

const authenticatedHandler = withAuth(handler)

export default withSecureValidation({
  bodySchema: CreateQuestionSchema,
  allowedMethods: ['POST'],
  sanitizeInput: true,
  rateLimit: { maxRequests: 50, windowMs: 15 * 60 * 1000 } // 50 requests per 15 minutes
}, authenticatedHandler)