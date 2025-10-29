import type { NextApiResponse } from 'next'
import { testOps } from '@/src/lib/db-operations'
import { withSecureValidation, ValidatedRequest, sendSuccess, sendError } from '@/src/lib/validation-middleware'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { CreateTestSchema, CreateTestInput } from '@/src/lib/validation'

async function handler(req: ValidatedRequest<CreateTestInput> & AuthenticatedRequest, res: NextApiResponse) {
  try {
    const body = req.validatedBody!

    // Get all assignments to collect their subjects
    const { prisma } = await import('@/src/lib/prisma')
    const assignments = await prisma.assignment.findMany({
      where: { id: { in: body.assignment_ids! } }
    })

    if (assignments.length === 0) {
      throw new Error('No valid assignments found')
    }

    // Use first assignment as primary assignment_id
    const primaryAssignment = assignments[0]

    // Collect all unique subjects from selected assignments
    const allSubjects = new Set<string>()
    assignments.forEach(assignment => {
      // Add the main subject_name
      if (assignment.subject_name) {
        allSubjects.add(assignment.subject_name)
      }
      // Add any additional subjects from the subjects array
      if ((assignment as any).subjects) {
        (assignment as any).subjects.forEach((subject: string) => allSubjects.add(subject))
      }
    })

    // Prepare data for database operation - single combined test
    const testData = {
      title: body.title!,
      description: body.description,
      duration: body.duration!,
      assignment_id: primaryAssignment.id,
      subjects: Array.from(allSubjects),
      created_by: body.created_by!
    }

    const test = await testOps.create(testData)
    sendSuccess(res, {
      test,
      combined_subjects: Array.from(allSubjects),
      assignments_count: assignments.length
    }, `Combined test created successfully with ${allSubjects.size} subjects from ${assignments.length} assignments`, 201)
  } catch (error: any) {
    console.error('Test creation error:', error)
    sendError(res, error.message || 'Failed to create test', 500)
  }
}

export default withAuth(async (req: AuthenticatedRequest, res: NextApiResponse) => {
  return withSecureValidation({
    bodySchema: CreateTestSchema,
    allowedMethods: ['POST'],
    sanitizeInput: true,
    rateLimit: { maxRequests: 30, windowMs: 15 * 60 * 1000 }
  }, handler)(req, res)
})