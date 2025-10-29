import type { NextApiRequest, NextApiResponse } from 'next'
import { z } from 'zod'
import { sanitizeObject } from './validation'

// Enhanced request type with validated data
export interface ValidatedRequest<TBody = any, TQuery = any> extends NextApiRequest {
  validatedBody?: TBody
  validatedQuery?: TQuery
}

// Validation error response type
export interface ValidationErrorResponse {
  error: string
  details?: Array<{
    field: string
    message: string
    code: string
  }>
  timestamp: string
}

// Success response wrapper
export interface ApiResponse<T = any> {
  data?: T
  message?: string
  timestamp: string
}

// Validation middleware options
export interface ValidationOptions {
  bodySchema?: z.ZodSchema
  querySchema?: z.ZodSchema
  sanitizeInput?: boolean
  allowEmptyBody?: boolean
}

// Custom validation error class
export class ValidationError extends Error {
  public details: Array<{
    field: string
    message: string
    code: string
  }>

  constructor(message: string, details: Array<{ field: string; message: string; code: string }>) {
    super(message)
    this.name = 'ValidationError'
    this.details = details
  }
}

// Format Zod errors into a more user-friendly format
const formatZodError = (error: z.ZodError): Array<{ field: string; message: string; code: string }> => {
  return error.errors.map(err => ({
    field: err.path.join('.') || 'root',
    message: err.message,
    code: err.code
  }))
}

// Main validation middleware function
export function withValidation<TBody = any, TQuery = any>(
  options: ValidationOptions,
  handler: (req: ValidatedRequest<TBody, TQuery>, res: NextApiResponse) => Promise<void> | void
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      const validatedReq = req as ValidatedRequest<TBody, TQuery>

      // Validate request body if schema is provided
      if (options.bodySchema) {
        if (!req.body && !options.allowEmptyBody) {
          return res.status(400).json({
            error: 'Request body is required',
            timestamp: new Date().toISOString()
          } as ValidationErrorResponse)
        }

        if (req.body) {
          try {
            // Sanitize input if enabled
            const bodyToValidate = options.sanitizeInput ? sanitizeObject(req.body) : req.body
            
            // Validate the body
            const validatedBody = options.bodySchema.parse(bodyToValidate)
            validatedReq.validatedBody = validatedBody
          } catch (error) {
            if (error instanceof z.ZodError) {
              const details = formatZodError(error)
              return res.status(400).json({
                error: 'Invalid request body',
                details,
                timestamp: new Date().toISOString()
              } as ValidationErrorResponse)
            }
            throw error
          }
        }
      }

      // Validate query parameters if schema is provided
      if (options.querySchema) {
        try {
          const validatedQuery = options.querySchema.parse(req.query)
          validatedReq.validatedQuery = validatedQuery
        } catch (error) {
          if (error instanceof z.ZodError) {
            const details = formatZodError(error)
            return res.status(400).json({
              error: 'Invalid query parameters',
              details,
              timestamp: new Date().toISOString()
            } as ValidationErrorResponse)
          }
          throw error
        }
      }

      // Call the actual handler
      await handler(validatedReq, res)
    } catch (error) {
      console.error('Validation middleware error:', error)
      
      if (error instanceof ValidationError) {
        return res.status(400).json({
          error: error.message,
          details: error.details,
          timestamp: new Date().toISOString()
        } as ValidationErrorResponse)
      }

      // Handle other errors
      return res.status(500).json({
        error: 'Internal server error',
        timestamp: new Date().toISOString()
      } as ValidationErrorResponse)
    }
  }
}

// Convenience function for body-only validation
export function withBodyValidation<TBody = any>(
  schema: z.ZodSchema<TBody>,
  handler: (req: ValidatedRequest<TBody>, res: NextApiResponse) => Promise<void> | void,
  sanitizeInput = true
) {
  return withValidation<TBody>(
    {
      bodySchema: schema,
      sanitizeInput
    },
    handler
  )
}

// Convenience function for query-only validation
export function withQueryValidation<TQuery = any>(
  schema: z.ZodSchema<TQuery>,
  handler: (req: ValidatedRequest<any, TQuery>, res: NextApiResponse) => Promise<void> | void
) {
  return withValidation<any, TQuery>(
    {
      querySchema: schema
    },
    handler
  )
}

// Convenience function for both body and query validation
export function withFullValidation<TBody = any, TQuery = any>(
  bodySchema: z.ZodSchema<TBody>,
  querySchema: z.ZodSchema<TQuery>,
  handler: (req: ValidatedRequest<TBody, TQuery>, res: NextApiResponse) => Promise<void> | void,
  sanitizeInput = true
) {
  return withValidation<TBody, TQuery>(
    {
      bodySchema,
      querySchema,
      sanitizeInput
    },
    handler
  )
}

// Response helper functions
export const sendSuccess = <T>(res: NextApiResponse, data?: T, message?: string, statusCode = 200) => {
  res.status(statusCode).json({
    data,
    message,
    timestamp: new Date().toISOString()
  } as ApiResponse<T>)
}

export const sendError = (
  res: NextApiResponse,
  message: string,
  statusCode = 400,
  details?: Array<{ field: string; message: string; code: string }>
) => {
  res.status(statusCode).json({
    error: message,
    details,
    timestamp: new Date().toISOString()
  } as ValidationErrorResponse)
}

// Method validation helper
export function validateMethod(req: NextApiRequest, res: NextApiResponse, allowedMethods: string[]): boolean {
  if (!req.method || !allowedMethods.includes(req.method)) {
    res.setHeader('Allow', allowedMethods)
    res.status(405).json({
      error: `Method ${req.method} Not Allowed`,
      timestamp: new Date().toISOString()
    } as ValidationErrorResponse)
    return false
  }
  return true
}

// Rate limiting helper (basic implementation)
const requestCounts = new Map<string, { count: number; resetTime: number }>()

export function checkRateLimit(
  req: NextApiRequest,
  res: NextApiResponse,
  maxRequests = 100,
  windowMs = 15 * 60 * 1000 // 15 minutes
): boolean {
  const clientId = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'unknown'
  const now = Date.now()
  
  const clientData = requestCounts.get(clientId as string)
  
  if (!clientData || now > clientData.resetTime) {
    requestCounts.set(clientId as string, {
      count: 1,
      resetTime: now + windowMs
    })
    return true
  }
  
  if (clientData.count >= maxRequests) {
    res.status(429).json({
      error: 'Too many requests',
      timestamp: new Date().toISOString()
    } as ValidationErrorResponse)
    return false
  }
  
  clientData.count++
  return true
}

// Security headers helper
export function setSecurityHeaders(res: NextApiResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-XSS-Protection', '1; mode=block')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Content-Security-Policy', "default-src 'self'")
}

// Combined security and validation wrapper
export function withSecureValidation<TBody = any, TQuery = any>(
  options: ValidationOptions & {
    allowedMethods: string[]
    rateLimit?: { maxRequests: number; windowMs: number }
  },
  handler: (req: ValidatedRequest<TBody, TQuery>, res: NextApiResponse) => Promise<void> | void
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    // Set security headers
    setSecurityHeaders(res)
    
    // Validate HTTP method
    if (!validateMethod(req, res, options.allowedMethods)) {
      return
    }
    
    // Check rate limit if configured
    if (options.rateLimit) {
      if (!checkRateLimit(req, res, options.rateLimit.maxRequests, options.rateLimit.windowMs)) {
        return
      }
    }
    
    // Apply validation middleware
    return withValidation<TBody, TQuery>(options, handler)(req, res)
  }
}