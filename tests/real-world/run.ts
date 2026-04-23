/**
 * Real-World Test Runner
 * Execute: npm run test:real-world
 */

import { RealWorldTestHarness } from './harness';
import { scenarios } from './scenarios';
import { writeFileSync } from 'fs';
import { join } from 'path';

async function main() {
  console.log('🚀 MORPHEUS Real-World Testing');
  console.log('================================\n');
  console.log(`Testing ${scenarios.length} scenarios on production websites`);
  console.log('Using real Chromium (no JSDOM, no mocks)\n');

  const harness = new RealWorldTestHarness();

  try {
    const reports = await harness.runAllScenarios(scenarios);

    // Generate markdown report
    const reportContent = harness.generateReport(reports);
    const reportPath = join(__dirname, 'reports', `report-${Date.now()}.md`);
    writeFileSync(reportPath, reportContent);

    console.log(`\n✅ Report saved: ${reportPath}`);

    // Print summary
    const totalTests = reports.reduce((sum, r) => sum + r.results.length, 0);
    const totalPassed = reports.reduce((sum, r) => sum + r.summary.passed, 0);
    const avgAccuracy = reports.reduce((sum, r) => sum + r.summary.accuracy, 0) / reports.length;

    console.log('\n================================');
    console.log('📊 Final Summary');
    console.log('================================');
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${totalPassed} (${(totalPassed/totalTests*100).toFixed(1)}%)`);
    console.log(`Failed: ${totalTests - totalPassed}`);
    console.log(`Avg Accuracy: ${(avgAccuracy*100).toFixed(1)}%`);

    // Exit with error if accuracy < 80%
    if (avgAccuracy < 0.80) {
      console.log('\n❌ Accuracy below 80% threshold');
      process.exit(1);
    } else {
      console.log('\n✅ All tests completed successfully');
      process.exit(0);
    }
  } catch (error) {
    console.error('\n❌ Test run failed:', error);
    process.exit(1);
  }
}

main();
