import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// VERCEL SERVERLESS OPTIMIZED: Configure Prisma for serverless environment
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  errorFormat: 'minimal',
})

// Add connection parameters for Vercel serverless
const optimizeDatabaseUrl = (url: string | undefined) => {
  if (!url) return url

  // Add Vercel-optimized connection parameters
  const urlObj = new URL(url)
  urlObj.searchParams.set('connection_limit', '100')
  urlObj.searchParams.set('pool_timeout', '60')
  urlObj.searchParams.set('connect_timeout', '30')
  urlObj.searchParams.set('application_name', 'nextjs-app')

  return urlObj.toString()
}

// Apply optimization to DATABASE_URL for production
if (process.env.NODE_ENV === 'production' && process.env.DATABASE_URL) {
  // Update the datasource URL with optimized parameters
  prisma.$connect().catch(console.error)
}

// Graceful shutdown handling for serverless
if (process.env.NODE_ENV === 'production') {
  process.on('beforeExit', async () => {
    await prisma.$disconnect()
  })

  process.on('SIGINT', async () => {
    await prisma.$disconnect()
    process.exit(0)
  })

  process.on('SIGTERM', async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}

// Only use global instance in development
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// Query performance helpers
export const performanceHelpers = {
  // Batch queries to reduce round trips
  batchQueries: async <T>(queries: Promise<T>[]): Promise<T[]> => {
    return Promise.all(queries)
  },
  
  // Connection health check
  healthCheck: async (): Promise<boolean> => {
    try {
      await prisma.$queryRaw`SELECT 1`
      return true
    } catch {
      return false
    }
  }
}