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
let teacherId: string
let assignmentId: string

async function fullWorkflowHandler(index: number) {
  // Create Test
  const test = await prisma.test.create({
    data: {
      title: `Load Test ${index}`,
      description: 'Performance test',
      duration: 60,
      assignment_id: assignmentId,
      created_by: teacherId
    }
  })

  // Create Questions
  const questions = await Promise.all([
    prisma.question.create({
      data: {
        text: `MCQ Question ${index}`,
        type: 'MCQ',
        options: JSON.stringify(['A', 'B', 'C', 'D']),
        correct_answer: 'A',
        points: 4,
        tags: ['load-test'],
        assignment_id: assignmentId,
        created_by: teacherId
      }
    }),
    prisma.question.create({
      data: {
        text: `Short Answer Question ${index}`,
        type: 'SHORT_ANSWER',
        correct_answer: 'Sample answer',
        points: 5,
        tags: ['load-test'],
        assignment_id: assignmentId,
        created_by: teacherId
      }
    })
  ])

  // Link Questions to Test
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

  return { testId: test.id, questionCount: questions.length }
}

async function runWorkflowTest(concurrentRequests: number) {
  console.log(`\n🚀 Testing: ${concurrentRequests} parallel WORKFLOWS`)
  
  const startTime = performance.now()
  
  const requests = Array.from({ length: concurrentRequests }, (_, i) =>
    fullWorkflowHandler(i)
      .then(result => ({ success: true, ...result }))
      .catch(err => {
        if (i === 0) console.log('   Error:', err.message)
        return { success: false, error: err.message }
      })
  )
  
  const results = await Promise.all(requests)
  const endTime = performance.now()
  
  const successful = results.filter(r => r.success).length
  const failed = results.filter(r => !r.success).length
  const duration = endTime - startTime
  
  console.log(`📊 Results:`)
  console.log(`   Success: ${successful} | Failed: ${failed}`)
  console.log(`   Duration: ${duration.toFixed(2)}ms | Avg: ${(duration/concurrentRequests).toFixed(2)}ms`)
  console.log(`   Throughput: ${(concurrentRequests/(duration/1000)).toFixed(2)} workflows/s`)
  
  return { duration, successful, failed }
}

async function main() {
  console.log('═══════════════════════════════════════')
  console.log('  PHASE 4: FULL WORKFLOW LOAD TEST')
  console.log('  (Test + Questions + Linking)')
  console.log('═══════════════════════════════════════\n')
  
  console.log('🔧 Setting up test environment...')
  
  const testClass = await prisma.class.create({
    data: { name: 'Load Test Class', subjects: ['Math'] }
  })
  testClassId = testClass.id
  
  const testSection = await prisma.section.create({
    data: { name: 'Load Test Section', grade: '10', class_id: testClassId }
  })
  testSectionId = testSection.id
  
  const teacher = await prisma.profile.findFirst({ where: { role: 'TEACHER' } })
  if (!teacher) {
    console.log('❌ No teacher found')
    await prisma.$disconnect()
    process.exit(1)
  }
  teacherId = teacher.user_id
  
  const assignment = await prisma.assignment.create({
    data: {
      class_id: testClassId,
      section_id: testSectionId,
      subject_name: 'Math',
      teacher_id: teacherId
    }
  })
  assignmentId = assignment.id
  
  console.log('✅ Test environment ready\n')
  
  const loads = [10, 25, 50, 100, 250]
  const results = []
  
  for (const load of loads) {
    const result = await runWorkflowTest(load)
    results.push({ load, ...result })
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  
  console.log(`\n📈 Performance Summary:`)
  results.forEach(r => {
    console.log(`   ${r.load.toString().padStart(3)} workflows: ${(r.duration/r.load).toFixed(2)}ms avg | ${r.successful}/${r.load} success`)
  })
  
  const totalCreated = results.reduce((sum, r) => sum + r.successful, 0)
  console.log(`\n📊 Total Created:`)
  console.log(`   ${totalCreated} Tests`)
  console.log(`   ${totalCreated * 2} Questions (MCQ + SHORT_ANSWER)`)
  console.log(`   ${totalCreated * 2} Test-Question Links`)
  
  const degradation = results.length > 1 
    ? ((results[results.length-1].duration/results[results.length-1].load - results[0].duration/results[0].load) / (results[0].duration/results[0].load) * 100)
    : 0
  
  console.log(`\n⚡ Performance Analysis:`)
  console.log(`   Degradation: ${degradation.toFixed(2)}%`)
  console.log(`   ${degradation < 50 ? '✅' : '⚠️'} ${degradation < 50 ? 'Excellent scaling' : 'Review bottlenecks'}`)
  
  await prisma.$disconnect()
}

main()
