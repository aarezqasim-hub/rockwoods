import type { NextApiResponse } from 'next'
import { enrollmentOps } from '@/src/lib/db-operations'
import { withSecureValidation, ValidatedRequest, sendSuccess, sendError } from '@/src/lib/validation-middleware'
import { withAuth, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { CreateEnrollmentSchema, CreateEnrollmentInput } from '@/src/lib/validation'
import { prisma } from '@/src/lib/prisma'

async function handler(req: ValidatedRequest<CreateEnrollmentInput> & AuthenticatedRequest, res: NextApiResponse) {
   try {


     const currentUser = req.user

     if (!currentUser) {

       return res.status(401).json({
         error: 'Authentication required',
         timestamp: new Date().toISOString()
       });
     }



     if (req.method === 'GET') {


       // SECURITY: Role-based access for viewing enrollments
       if (currentUser.profile.role === 'ADMIN') {

         // Admins can view all enrollments
         const enrollments = await enrollmentOps.findAll()

         sendSuccess(res, enrollments)
       } else if (currentUser.profile.role === 'TEACHER') {
        // Teachers can only view enrollments for their assigned sections
        const teacherEnrollments = await prisma.enrollment.findMany({
          where: {
            section: {
              assignments: {
                some: {
                  teacher_id: currentUser.id
                }
              }
            }
          },
          include: {
            section: {
              include: {
                class: true,
                assignments: {
                  where: {
                    teacher_id: currentUser.id
                  },
                  select: {
                    subject_name: true
                  }
                }
              }
            },
            student: true
          }
        })
        sendSuccess(res, teacherEnrollments)
      } else if (currentUser.profile.role === 'STUDENT') {
        // Students can only view their own enrollment
        const studentEnrollment = await enrollmentOps.findByStudent(currentUser.id)
        sendSuccess(res, studentEnrollment ? [studentEnrollment] : [])
      } else {
        return sendError(res, 'Access denied', 403)
      }
    } else if (req.method === 'POST') {
      const { section_id, student_id } = req.validatedBody!

      // CRITICAL SECURITY: Only admins can create enrollments
      if (currentUser.profile.role !== 'ADMIN') {
        return sendError(res, 'Access denied. Only administrators can create enrollments.', 403)
      }

      // Validate that the student exists and has STUDENT role
      const student = await prisma.profile.findUnique({
        where: { user_id: student_id! },
        select: { role: true, first_name: true, last_name: true }
      })

      if (!student) {
        return sendError(res, 'Student not found', 404)
      }

      if (student.role !== 'STUDENT') {
        return sendError(res, 'User must have STUDENT role to be enrolled', 400)
      }

      // Validate that the section exists
      const section = await prisma.section.findUnique({
        where: { id: section_id! },
        include: { class: true }
      })

      if (!section) {
        return sendError(res, 'Section not found', 404)
      }

      // Check if student is already enrolled in this section
      const existingEnrollment = await prisma.enrollment.findUnique({
        where: {
          section_id_student_id: {
            section_id: section_id!,
            student_id: student_id!
          }
        }
      })

      if (existingEnrollment) {
        return sendError(res, 'Student is already enrolled in this section', 409)
      }

      const enrollmentData = {
        section_id: section_id!,
        student_id: student_id!
      }
      
      const enrollment = await enrollmentOps.create(enrollmentData)
      sendSuccess(res, enrollment, 'Enrollment created successfully', 201)
    }
  } catch (error: any) {
    console.error('Enrollment operation error:', error)
    
    // Handle specific database errors
    if (error.code === 'P2002') {
      return sendError(res, 'Student is already enrolled in this section', 409)
    }
    if (error.code === 'P2003') {
      return sendError(res, 'Invalid section or student ID', 400)
    }
    
    sendError(res, error.message || 'Failed to process enrollment request', 500)
  }
}

// Apply authentication first, then validation
const authenticatedHandler = withAuth(handler)

// Only apply body validation for POST requests, not GET
const validatedHandler = (req: any, res: any) => {
  if (req.method === 'POST') {
    return withSecureValidation({
      bodySchema: CreateEnrollmentSchema,
      allowedMethods: ['POST'],
      sanitizeInput: true,
      rateLimit: { maxRequests: 50, windowMs: 15 * 60 * 1000 }
    }, authenticatedHandler)(req, res)
  } else {
    // For GET requests, just apply authentication
    return authenticatedHandler(req, res)
  }
}

export default validatedHandler