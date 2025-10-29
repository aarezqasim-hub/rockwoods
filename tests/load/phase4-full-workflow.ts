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
let testSectionId: string
let testTeacherId: string

async function fullWorkflowHandler(index: number) {
  const assignment = await prisma.assignment.create({
    data: {
      class_id: testClassId,
      section_id: testSectionId,
      subject_name: 'Math',
      teacher_id: testTeacherId
    }
  })

  const test = await prisma.test.create({
    data: {
      title: `Load Test ${index}`,
      description: 'Performance test',
      duration: 60,
      assignment_id: assignment.id,
      created_by: testTeacherId
    }
  })

  const questions = await Promise.all([
    prisma.question.create({
      data: {
        text: `Question 1 for test ${index}`,
        type: 'MCQ',
        options: JSON.stringify(['A', 'B', 'C', 'D']),
        correct_answer: 'A',
        points: 4,
        tags: ['algebra'],
        assignment_id: assignment.id,
        created_by: testTeacherId
      }
    }),
    prisma.question.create({
      data: {
        text: `Question 2 for test ${index}`,
        type: 'SHORT_ANSWER',
        correct_answer: 'Sample answer',
        points: 5,
        tags: ['algebra'],
        assignment_id: assignment.id,
        created_by: testTeacherId
      }
    })
  ])

  await Promise.all(questions.map((q, i) => 
    prisma.testQuestion.create({
      data: {
        test_id: test.id,
        question_id: q.id,
        points: q.points,
        order_index: i
      }
    })
  ))

  return { success: true, assignmentId: assignment.id, testId: test.id, questionCount: questions.length }
}

async function runWorkflowTest(concurrentRequests: number) {
  console.log(`\n🚀 Testing: ${concurrentRequests} parallel FULL WORKFLOW requests`)
  
  const startTime = performance.now()
  
  const requests = Array.from({ length: concurrentRequests }, (_, i) => 
    fullWorkflowHandler(i)
      .then((result) => ({ success: true, id: i, ...result }))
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

async function workflowLoadTest() {
  console.log('═══════════════════════════════════════')
  console.log('  PHASE 4: FULL WORKFLOW LOAD TEST')
  console.log('  (Assignment → Test → Questions)')
  console.log('═══════════════════════════════════════\n')
  
  await validateDB()
  
  console.log('🔧 Setting up test environment...')
  
  const testClass = await prisma.class.create({
    data: { name: 'Load Test Class', subjects: ['Math'] }
  })
  testClassId = testClass.id
  
  const testSection = await prisma.section.create({
    data: {
      name: 'Load Test Section',
      grade: '10',
      class_id: testClassId
    }
  })
  testSectionId = testSection.id
  
  const teacher = await prisma.profile.findFirst({
    where: { role: 'TEACHER' }
  })
  
  if (!teacher) {
    console.log('❌ No teacher found in DB. Create a teacher first.')
    await prisma.$disconnect()
    process.exit(1)
  }
  
  testTeacherId = teacher.user_id
  console.log('✅ Test environment ready\n')
  
  const loads = [10, 25, 50, 100]
  const results = []
  
  for (const load of loads) {
    const result = await runWorkflowTest(load)
    results.push({ load, ...result })
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  
  console.log(`\n📈 Performance Summary:`)
  results.forEach(r => {
    console.log(`   ${r.load.toString().padStart(3)} workflows: ${r.avgResponseTime.toFixed(2)}ms avg | ${r.successful}/${r.load} success`)
  })
  
  const totalCreated = results.reduce((sum, r) => sum + r.successful, 0)
  console.log(`\n📊 Total Created:`)
  console.log(`   ${totalCreated} Assignments`)
  console.log(`   ${totalCreated} Tests`)
  console.log(`   ${totalCreated * 2} Questions`)
  
  console.log(`\n📝 Test Data IDs:`)
  console.log(`   Class: ${testClassId}`)
  console.log(`   Section: ${testSectionId}`)
  console.log(`   Teacher: ${testTeacherId}`)
  console.log('💾 All data preserved in DB for inspection')
  
  await prisma.$disconnect()
}

workflowLoadTest()
