import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseServer } from './supabase-server'
import { prisma } from './prisma'
import type { UserRole, Profile } from '@/src/types/database'

export interface AuthenticatedUser {
  id: string
  email: string
  profile: Profile
}

export interface AuthenticatedRequest extends NextApiRequest {
  user: AuthenticatedUser
}

/**
 * Authentication middleware that enforces JWT-only authentication
 * SECURITY: Removed dangerous x-user-id header fallback that allowed authentication bypass
 */
export function withAuth(handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>) {
   return async (req: NextApiRequest, res: NextApiResponse) => {
     try {

       const authHeader = req.headers.authorization

      // Validate Authorization header presence
      if (!authHeader) {
        return res.status(401).json({
          error: 'Authentication required',
          message: 'Authorization header is missing'
        })
      }

      // Validate Bearer token format
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          error: 'Invalid authentication format',
          message: 'Authorization header must use Bearer token format'
        })
      }

      const token = authHeader.substring(7)
      
      // Validate token is not empty
      if (!token || token.trim() === '') {
        return res.status(401).json({
          error: 'Invalid token',
          message: 'Bearer token cannot be empty'
        })
      }

      // Verify JWT token with Supabase
      const { data: { user }, error: authError } = await supabaseServer.auth.getUser(token)
      
      if (authError) {
        console.error('JWT verification failed:', authError.message)
        return res.status(401).json({
          error: 'Authentication failed',
          message: 'Invalid or expired token'
        })
      }

      if (!user) {
        return res.status(401).json({
          error: 'Authentication failed',
          message: 'User not found'
        })
      }

      // Validate user has required fields
      if (!user.id || !user.email) {
        return res.status(401).json({
          error: 'Invalid user data',
          message: 'User missing required fields'
        })
      }

      // Get user profile with validation and retry logic
       let profile
       const maxRetries = 3
       let retryCount = 0

       while (retryCount < maxRetries) {
         try {
           profile = await prisma.profile.findUnique({
             where: { user_id: user.id }
           })
           break // Success, exit retry loop
         } catch (error) {
           retryCount++
           console.error(`Profile fetch attempt ${retryCount} failed:`, error)

           if (retryCount >= maxRetries) {
             console.error('Max retries reached for profile fetch')
             return res.status(500).json({
               error: 'Database connection failed',
               message: 'Unable to fetch user profile after multiple attempts'
             })
           }

           // Wait before retry (exponential backoff)
           await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 100))
         }
       }

       if (!profile) {
         return res.status(401).json({
           error: 'Profile not found',
           message: 'User profile does not exist'
         })
       }

      // Validate profile has required role
      if (!profile.role) {
        return res.status(401).json({
          error: 'Invalid profile',
          message: 'User profile missing role'
        })
      }

      // Create authenticated request with validated user data
      const authenticatedReq = req as AuthenticatedRequest
      authenticatedReq.user = {
        id: user.id,
        email: user.email,
        profile: profile as Profile
      }



      return handler(authenticatedReq, res)
    } catch (error) {
      console.error('Auth middleware error:', error)
      return res.status(500).json({
        error: 'Authentication system error',
        message: 'Internal authentication failure'
      })
    }
  }
}

/**
 * Role-based access control middleware with enhanced validation
 * @param roles Array of allowed roles for the endpoint
 */
export function withRole(roles: UserRole[]) {
  return function(handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>) {
    return withAuth(async (req: AuthenticatedRequest, res: NextApiResponse) => {
      try {
        const userRole = req.user.profile.role as UserRole

        // Validate role exists and is allowed
        if (!userRole) {
          return res.status(403).json({
            error: 'Access denied',
            message: 'User role not defined'
          })
        }

        if (!roles.includes(userRole)) {
          return res.status(403).json({
            error: 'Insufficient permissions',
            message: `Access denied. Required roles: ${roles.join(', ')}`
          })
        }

        return handler(req, res)
      } catch (error) {
        console.error('Role validation error:', error)
        return res.status(500).json({
          error: 'Authorization system error',
          message: 'Internal authorization failure'
        })
      }
    })
  }
}

/**
 * Utility function to check if user has specific role
 */
export function hasRole(user: AuthenticatedUser, role: UserRole): boolean {
  return user.profile.role === role
}

/**
 * Utility function to check if user has any of the specified roles
 */
export function hasAnyRole(user: AuthenticatedUser, roles: UserRole[]): boolean {
  return roles.includes(user.profile.role as UserRole)
}