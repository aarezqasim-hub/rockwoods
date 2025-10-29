import { execSync } from 'child_process'
import { writeFileSync } from 'fs'

const tests = [
  { name: 'Phase 1', file: 'phase1-simulator.ts', desc: 'Code Efficiency (No DB)' },
  { name: 'Phase 2', file: 'phase2-db-test.ts', desc: 'DB Read Load Test' },
  { name: 'Phase 3', file: 'phase3-write-test.ts', desc: 'DB Write Load Test' },
  { name: 'Phase 4', file: 'phase4-api-simple.ts', desc: 'Full Workflow Test' }
]

async function runAllTests() {
  console.log('═══════════════════════════════════════')
  console.log('  RUNNING ALL LOAD TESTS')
  console.log('═══════════════════════════════════════\n')

  const results: any[] = []

  for (const test of tests) {
    console.log(`\n▶️  Running ${test.name}: ${test.desc}`)
    console.log('─'.repeat(50))
    
    try {
      console.log('   Running... (this may take 1-2 minutes)')
      const output = execSync(`npx tsx tests/load/${test.file}`, {
        encoding: 'utf-8',
        stdio: 'pipe',
        cwd: process.cwd(),
        timeout: 180000,
        maxBuffer: 10 * 1024 * 1024
      })
      
      results.push({
        name: test.name,
        desc: test.desc,
        status: 'SUCCESS',
        output: output
      })
      
      console.log('✅ Completed\n')
    } catch (error: any) {
      results.push({
        name: test.name,
        desc: test.desc,
        status: 'FAILED',
        output: error.stdout || error.message
      })
      
      console.log('❌ Failed\n')
    }
    
    await new Promise(r => setTimeout(r, 2000))
  }

  console.log('\n═══════════════════════════════════════')
  console.log('  ALL TESTS COMPLETED')
  console.log('═══════════════════════════════════════\n')

  // Generate markdown report
  let markdown = `# Load Test Results\n\n`
  markdown += `**Date:** ${new Date().toISOString()}\n\n`
  markdown += `## Summary\n\n`

  results.forEach(r => {
    markdown += `- **${r.name}** (${r.desc}): ${r.status === 'SUCCESS' ? '✅' : '❌'} ${r.status}\n`
  })

  markdown += `\n---\n\n`

  results.forEach(r => {
    markdown += `## ${r.name}: ${r.desc}\n\n`
    markdown += `**Status:** ${r.status}\n\n`
    markdown += `\`\`\`\n${r.output}\n\`\`\`\n\n`
    markdown += `---\n\n`
  })

  writeFileSync('LOAD_TEST_RESULTS.md', markdown)
  console.log('📄 Report saved to LOAD_TEST_RESULTS.md\n')
}

runAllTests()
