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

let testClassId: string

async function writeHandler(userId: string, index: number) {
  const testData = await prisma.section.create({
    data: {
      name: `Load Test Section ${index}`,
      grade: '10',
      class_id: testClassId
    }
  })
  
  return { success: true, id: testData.id }
}

async function runWriteTest(concurrentRequests: number) {
  console.log(`\n🚀 Testing: ${concurrentRequests} parallel WRITE requests`)
  
  const startTime = performance.now()
  
  const requests = Array.from({ length: concurrentRequests }, (_, i) => 
    writeHandler(`user-${i}`, i)
      .then(() => ({ success: true, id: i }))
      .catch(err => {
        if (i === 0) console.log('   Error sample:', err.message)
        return { success: false, id: i, error: err.message }
      })
  )
  
  const results = await Promise.all(requests)
  
  const endTime = performance.now()
  
  const successful = results.filter(r => r.success).length
  const failed = results.filter(r => !r.success).length
  const duration = endTime - startTime
  const avgResponseTime = duration / concurrentRequests
  
  console.log(`📊 Results:`)
  console.log(`   Success: ${successful} | Failed: ${failed}`)
  console.log(`   Duration: ${duration.toFixed(2)}ms | Avg: ${avgResponseTime.toFixed(2)}ms`)
  console.log(`   Throughput: ${(concurrentRequests / (duration / 1000)).toFixed(2)} req/s`)
  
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
    await prisma.$disconnect()
    process.exit(1)
  }
}

async function writeLoadTest() {
  console.log('═══════════════════════════════════════')
  console.log('  PHASE 3: WRITE LOAD TEST')
  console.log('  (Create + Delete Operations)')
  console.log('═══════════════════════════════════════\n')
  
  await validateDB()
  
  console.log('🔧 Creating test class...')
  const testClass = await prisma.class.create({
    data: { name: 'Load Test Class', subjects: ['Test'] }
  })
  testClassId = testClass.id
  console.log('✅ Test class created\n')
  
  const loads = [50, 100, 250, 500, 1000]
  const results = []
  
  for (const load of loads) {
    const result = await runWriteTest(load)
    results.push({ load, ...result })
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  
  console.log(`\n📈 Performance Summary:`)
  results.forEach(r => {
    console.log(`   ${r.load.toString().padStart(4)} writes: ${r.avgResponseTime.toFixed(2)}ms avg | ${r.successful}/${r.load} success`)
  })
  
  const degradation = ((results[4].avgResponseTime - results[0].avgResponseTime) / results[0].avgResponseTime) * 100
  console.log(`\n⚠️  Degradation (50 → 1k): ${degradation.toFixed(2)}%`)
  
  if (results[4].successful < results[4].load * 0.9) {
    console.log('❌ WARNING: Write operations failing at high load!')
  } else {
    console.log('✅ Write operations handling load well!')
  }
  
  console.log('\n📝 Test class ID:', testClassId)
  console.log('💾 Data preserved in DB for inspection')
  
  await prisma.$disconnect()
}

writeLoadTest()
