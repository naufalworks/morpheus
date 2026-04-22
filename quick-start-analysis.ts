#!/usr/bin/env tsx

/**
 * Quick Start Guide for MORPHEUS Analysis
 *
 * This script demonstrates how to use the analysis tools
 */

import { ResultsAnalyzer } from './analyze-results';

async function quickStart() {
  console.log('MORPHEUS Analysis Quick Start\n');
  console.log('================================\n');

  console.log('1. Run your tests and save results to test-results/');
  console.log('   Example: npm run test:real-world\n');

  console.log('2. Analyze results:');
  console.log('   npm run analyze\n');

  console.log('3. View outputs:');
  console.log('   - Console: Immediate summary with metrics');
  console.log('   - Markdown: test-results/analysis-{timestamp}.md');
  console.log('   - CSV: test-results/analysis-{timestamp}.csv\n');

  console.log('4. Review recommendations in markdown report\n');

  console.log('Test Result Format:');
  console.log('-------------------');
  console.log(`{
  "timestamp": Date.now(),
  "site": "example.com",
  "url": "https://example.com/page",
  "element": "Button description",
  "result": {
    "label": "predicted_label",
    "confidence": 0.95,
    "source": "knowledge_base",
    "latency": 0.18,
    "cost": 0
  },
  "expected": "actual_label",  // Optional: for accuracy
  "correct": true              // Optional: for accuracy
}\n`);

  console.log('Key Metrics:');
  console.log('------------');
  console.log('- Accuracy: % of correct predictions (target: 95%)');
  console.log('- Latency P95: 95th percentile latency (target: < 500ms)');
  console.log('- KB Hit Rate: % from knowledge base (target: 90%)');
  console.log('- Cost: Average cost per classification (target: < $0.00003)\n');

  console.log('For more details, see README-ANALYSIS.md\n');
}

if (require.main === module) {
  quickStart();
}
