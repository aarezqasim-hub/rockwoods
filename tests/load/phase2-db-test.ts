import { performance } from 'perf_hooks'
import { PrismaClient } from '@prisma/client'

const dbUrl = process.env.DATABASE_URL || ''
const separator = dbUrl.includes('?') ? '&' : '?'
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: dbUrl + separator + 'connection_limit=48&pool_timeout=60'
    }
  }
})

async function realHandler(userId: string, role: string) {
  if (role !== 'ADMIN') {
    throw new Error('Admin access required')
  }

  const [sections, classes, assignments, teachers] = await Promise.all([
    prisma.section.findMany({ include: { class: true } }),
    prisma.class.findMany({ orderBy: { name: 'asc' } }),
    prisma.assignment.findMany({ include: { class: true, section: true, teacher: true } }),
    prisma.profile.findMany({ where: { role: 'TEACHER' }, select: { id: true, user_id: true, first_name: true, last_name: true, role: true }, orderBy: { first_name: 'asc' } })
  ])

  return { sections, classes, assignments, teachers }
}

async function runLoadTest(concurrentRequests: number) {
  console.log(`\n🚀 Testing: ${concurrentRequests} parallel requests`)
  
  const memBefore = process.memoryUsage()
  const startTime = performance.now()
  
  const requests = Array.from({ length: concurrentRequests }, (_, i) => 
    realHandler(`user-${i}`, 'ADMIN')
      .then(() => ({ success: true, id: i }))
      .catch(err => {
        if (i === 0) console.log('   Error sample:', err.message)
        return { success: false, id: i, error: err.message }
      })
  )
  
  const results = await Promise.all(requests)
  
  const endTime = performance.now()
  const memAfter = process.memoryUsage()
  
  const successful = results.filter(r => r.success).length
  const failed = results.filter(r => !r.success).length
  const duration = endTime - startTime
  const avgResponseTime = duration / concurrentRequests
  
  console.log(`📊 Results:`)
  console.log(`   Success: ${successful} | Failed: ${failed}`)
  console.log(`   Duration: ${duration.toFixed(2)}ms | Avg: ${avgResponseTime.toFixed(2)}ms`)
  console.log(`   Throughput: ${(concurrentRequests / (duration / 1000)).toFixed(2)} req/s`)
  console.log(`   Memory: ${((memAfter.heapUsed - memBefore.heapUsed) / 1024 / 1024).toFixed(2)} MB`)
  
  return { duration, avgResponseTime, successful, failed }
}

async function validateDB() {
  console.log('🔍 Validating DB connection...')
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log('✅ DB connection successful\n')
    return true
  } catch (error: any) {
    console.log('❌ DB connection failed!')
    console.log('Error:', error.message)
    console.log('\nCheck your DATABASE_URL in .env file')
    await prisma.$disconnect()
    process.exit(1)
  }
}

async function gradualLoadTest() {
  console.log('═══════════════════════════════════════')
  console.log('  PHASE 2: DB LOAD TEST')
  console.log('  (Real Prisma Queries)')
  console.log('═══════════════════════════════════════\n')
  
  await validateDB()
  
  const loads = [100, 500, 1000, 2500, 5000, 10000]
  const results = []
  
  for (const load of loads) {
    const result = await runLoadTest(load)
    results.push({ load, ...result })
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  
  console.log(`\n📈 Performance Summary:`)
  results.forEach(r => {
    console.log(`   ${r.load.toString().padStart(5)} users: ${r.avgResponseTime.toFixed(2)}ms avg | ${r.successful}/${r.load} success`)
  })
  
  const degradation = ((results[5].avgResponseTime - results[0].avgResponseTime) / results[0].avgResponseTime) * 100
  console.log(`\n⚠️  Degradation (100 → 10k): ${degradation.toFixed(2)}%`)
  
  if (degradation > 50) console.log('❌ WARNING: Significant DB bottleneck!')
  else console.log('✅ DB handling load well!')
  
  await prisma.$disconnect()
}

gradualLoadTest()
