import type { NextApiResponse } from 'next'
import { profileOps } from '@/src/lib/db-operations'
import { withSecureValidation, ValidatedRequest, sendSuccess, sendError } from '@/src/lib/validation-middleware'
import { withAuth, withRole, AuthenticatedRequest } from '@/src/lib/auth-middleware'
import { UpdateProfileRoleSchema, UserIdParamSchema } from '@/src/lib/validation'
import { z } from 'zod'

// Schema for different methods
const ProfileMethodSchema = z.object({
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN'])
})

// Schema for profile updates (non-role fields)
const ProfileUpdateSchema = z.object({
  first_name: z.string().min(1).max(100).optional(),
  last_name: z.string().min(1).max(100).optional(),
  // Explicitly exclude role from general updates
}).strict()

async function handler(req: ValidatedRequest<{ role?: 'STUDENT' | 'TEACHER' | 'ADMIN', first_name?: string, last_name?: string }, { userId: string }> & AuthenticatedRequest, res: NextApiResponse) {
  try {
    const { userId } = req.validatedQuery!
    const currentUser = req.user

    if (req.method === 'GET') {
      // Users can view their own profile, admins can view any profile
      if (currentUser.id !== userId && currentUser.profile.role !== 'ADMIN') {
        return sendError(res, 'Access denied. You can only view your own profile.', 403)
      }

      const profile = await profileOps.findByUserId(userId)
      if (!profile) {
        return sendError(res, 'Profile not found', 404)
      }
      sendSuccess(res, profile)
    } else if (req.method === 'PUT') {
      const requestBody = req.validatedBody!

      // Check if this is a role change request
      if ('role' in requestBody && requestBody.role !== undefined) {
        // CRITICAL SECURITY: Only admins can change user roles
        if (currentUser.profile.role !== 'ADMIN') {
          return sendError(res, 'Access denied. Only administrators can change user roles.', 403)
        }

        // Prevent self-demotion (admin removing their own admin role)
        if (currentUser.id === userId && requestBody.role !== 'ADMIN') {
          return sendError(res, 'Access denied. Administrators cannot remove their own admin privileges.', 403)
        }

        const profile = await profileOps.updateRole(userId, requestBody.role)
        sendSuccess(res, profile, 'User role updated successfully')
      } else {
        // Regular profile updates - users can only update their own profile
        if (currentUser.id !== userId) {
          return sendError(res, 'Access denied. You can only update your own profile.', 403)
        }

        // For non-role updates, use a different update method
        const updateData = {
          ...(requestBody.first_name && { first_name: requestBody.first_name }),
          ...(requestBody.last_name && { last_name: requestBody.last_name })
        }

        if (Object.keys(updateData).length === 0) {
          return sendError(res, 'No valid fields to update', 400)
        }

        const profile = await profileOps.updateProfile(userId, updateData)
        sendSuccess(res, profile, 'Profile updated successfully')
      }
    }
  } catch (error: any) {
    console.error('Profile operation error:', error)
    sendError(res, error.message || 'Failed to process profile request', 500)
  }
}

// Apply authentication to all requests
const authenticatedHandler = withAuth(handler)

// Only apply body validation for PUT requests, not GET
const validatedHandler = (req: any, res: any) => {
  if (req.method === 'PUT') {
    return withSecureValidation({
      bodySchema: z.union([ProfileMethodSchema, ProfileUpdateSchema]),
      querySchema: UserIdParamSchema,
      allowedMethods: ['PUT'],
      sanitizeInput: true,
      rateLimit: { maxRequests: 100, windowMs: 15 * 60 * 1000 }
    }, authenticatedHandler)(req, res)
  } else {
    // For GET requests, only validate query parameters
    return withSecureValidation({
      querySchema: UserIdParamSchema,
      allowedMethods: ['GET'],
      rateLimit: { maxRequests: 100, windowMs: 15 * 60 * 1000 }
    }, authenticatedHandler)(req, res)
  }
}

export default validatedHandler