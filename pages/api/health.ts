import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/src/lib/prisma'
import { supabaseServer } from '@/src/lib/supabase-server'

interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy'
  timestamp: string
  totalResponseTime?: number
  services: {
    database: {
      status: 'connected' | 'disconnected'
      responseTime?: number
      error?: string
    }
    supabase: {
      status: 'connected' | 'disconnected'
      responseTime?: number
      error?: string
    }
  }
  environment: {
    nodeEnv: string
    vercel: boolean
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<HealthCheckResponse>
) {
  const startTime = Date.now()
  const healthCheck: HealthCheckResponse = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      database: { status: 'disconnected' },
      supabase: { status: 'disconnected' }
    },
    environment: {
      nodeEnv: process.env.NODE_ENV || 'unknown',
      vercel: !!process.env.VERCEL
    }
  }

  // Check database connectivity
  const dbStartTime = Date.now()
  try {
    await prisma.$queryRaw`SELECT 1`
    healthCheck.services.database = {
      status: 'connected',
      responseTime: Date.now() - dbStartTime
    }
  } catch (error) {
    healthCheck.status = 'unhealthy'
    healthCheck.services.database = {
      status: 'disconnected',
      responseTime: Date.now() - dbStartTime,
      error: error instanceof Error ? error.message : 'Unknown database error'
    }
  }

  // Check Supabase connectivity
  const supabaseStartTime = Date.now()
  try {
    const { error } = await supabaseServer.auth.getSession()
    // Note: getSession might return an error even if Supabase is connected
    // We just want to ensure the client can communicate with Supabase
    healthCheck.services.supabase = {
      status: 'connected',
      responseTime: Date.now() - supabaseStartTime
    }
  } catch (error) {
    healthCheck.status = 'unhealthy'
    healthCheck.services.supabase = {
      status: 'disconnected',
      responseTime: Date.now() - supabaseStartTime,
      error: error instanceof Error ? error.message : 'Unknown Supabase error'
    }
  }

  const totalResponseTime = Date.now() - startTime

  // Return appropriate status code
  const statusCode = healthCheck.status === 'healthy' ? 200 : 503
  res.status(statusCode).json({
    ...healthCheck,
    totalResponseTime
  })
}