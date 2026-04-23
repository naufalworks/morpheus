/**
 * Real-World Test Harness
 * Orchestrates end-to-end testing on production websites
 */

import { RealWorldTestEnvironment } from './setup';
import { PerformanceHarness } from './performance-harness';
import { Morpheus } from '../../src/core/Morpheus';
import { CVLEncoder } from '../../src/core/CVLEncoder';
import type { TestScenario, ElementTest } from './scenarios';
import type { SceneGraph } from '../../src/types/SceneGraph';

export interface TestResult {
  scenario: string;
  element: ElementTest;
  actual: {
    label: string;
    confidence: number;
    source: string;
    cvl: string;
  };
  performance: {
    latency: number;
  };
  passed: boolean;
}

export interface ScenarioReport {
  scenario: string;
  website: string;
  results: TestResult[];
  summary: {
    passed: number;
    failed: number;
    accuracy: number;
    avgLatency: number;
    kbHitRate: number;
  };
}

export class RealWorldTestHarness {
  private env: RealWorldTestEnvironment;
  private morpheus: Morpheus;
  private cvlEncoder: CVLEncoder;
  private perfHarness: PerformanceHarness;

  constructor() {
    this.env = new RealWorldTestEnvironment();
    this.morpheus = new Morpheus();
    this.cvlEncoder = new CVLEncoder();
    this.perfHarness = new PerformanceHarness();
  }

  async runScenario(scenario: TestScenario): Promise<ScenarioReport> {
    console.log(`\n🔍 Testing: ${scenario.name}`);
    console.log(`   URL: ${scenario.website}`);

    await this.env.setup();

    try {
      await this.env.goto(scenario.website);
      console.log(`   ✓ Page loaded`);

      const results: TestResult[] = [];
      let kbHits = 0;

      for (const elementTest of scenario.elements) {
        console.log(`\n   Testing: ${elementTest.context}`);
        console.log(`   Selector: ${elementTest.selector}`);

        try {
          // Extract scene graph from real DOM
          const sceneGraph = await this.env.extractSceneGraph(elementTest.selector);

          // Encode to CVL
          const cvl = this.cvlEncoder.encode(sceneGraph);
          console.log(`   CVL: ${cvl.raw}`);

          // Classify with MORPHEUS (pass sceneGraph, not element)
          const start = performance.now();
          const cvlString = cvl.raw;

          // Use KnowledgeBase directly for classification
          const matches = this.morpheus['knowledgeBase'].findMatches(cvlString, undefined, {
            minConfidence: 0.5,
            maxResults: 5
          });

          const result = matches.length > 0 ? {
            label: matches[0].pattern.label,
            confidence: matches[0].similarity,
            source: 'knowledge-base' as const,
            cvl: cvlString,
            latency: 0
          } : {
            label: 'unknown',
            confidence: 0,
            source: 'knowledge-base' as const,
            cvl: cvlString,
            latency: 0
          };

          const latency = performance.now() - start;

          if (result.source === 'knowledge-base') kbHits++;

          const passed = result.label === elementTest.expectedLabel;

          console.log(`   Result: ${result.label} (confidence: ${result.confidence.toFixed(2)}, source: ${result.source})`);
          console.log(`   Expected: ${elementTest.expectedLabel}`);
          console.log(`   ${passed ? '✓ PASS' : '✗ FAIL'}`);
          console.log(`   Latency: ${latency.toFixed(2)}ms`);

          results.push({
            scenario: scenario.name,
            element: elementTest,
            actual: {
              label: result.label,
              confidence: result.confidence,
              source: result.source,
              cvl: cvl.raw
            },
            performance: {
              latency
            },
            passed
          });
        } catch (error) {
          console.log(`   ✗ ERROR: ${error instanceof Error ? error.message : String(error)}`);
          results.push({
            scenario: scenario.name,
            element: elementTest,
            actual: {
              label: 'ERROR',
              confidence: 0,
              source: 'error',
              cvl: ''
            },
            performance: {
              latency: 0
            },
            passed: false
          });
        }
      }

      const passed = results.filter(r => r.passed).length;
      const failed = results.filter(r => !r.passed).length;
      const avgLatency = results.reduce((sum, r) => sum + r.performance.latency, 0) / results.length;

      console.log(`\n   Summary: ${passed}/${results.length} passed (${(passed/results.length*100).toFixed(1)}%)`);
      console.log(`   Avg Latency: ${avgLatency.toFixed(2)}ms`);
      console.log(`   KB Hit Rate: ${(kbHits/results.length*100).toFixed(1)}%`);

      return {
        scenario: scenario.name,
        website: scenario.website,
        results,
        summary: {
          passed,
          failed,
          accuracy: passed / results.length,
          avgLatency,
          kbHitRate: kbHits / results.length
        }
      };
    } finally {
      await this.env.cleanup();
    }
  }

  async runAllScenarios(scenarios: TestScenario[]): Promise<ScenarioReport[]> {
    const reports: ScenarioReport[] = [];

    for (const scenario of scenarios) {
      try {
        const report = await this.runScenario(scenario);
        reports.push(report);
      } catch (error) {
        console.error(`\n✗ Scenario failed: ${scenario.name}`);
        console.error(`  Error: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return reports;
  }

  generateReport(reports: ScenarioReport[]): string {
    const totalTests = reports.reduce((sum, r) => sum + r.results.length, 0);
    const totalPassed = reports.reduce((sum, r) => sum + r.summary.passed, 0);
    const avgAccuracy = reports.reduce((sum, r) => sum + r.summary.accuracy, 0) / reports.length;
    const avgLatency = reports.reduce((sum, r) => sum + r.summary.avgLatency, 0) / reports.length;
    const avgKBHitRate = reports.reduce((sum, r) => sum + r.summary.kbHitRate, 0) / reports.length;

    let report = `# Real-World Test Report\n\n`;
    report += `**Date:** ${new Date().toISOString()}\n\n`;
    report += `## Overall Summary\n\n`;
    report += `- **Total Tests:** ${totalTests}\n`;
    report += `- **Passed:** ${totalPassed} (${(totalPassed/totalTests*100).toFixed(1)}%)\n`;
    report += `- **Failed:** ${totalTests - totalPassed}\n`;
    report += `- **Avg Accuracy:** ${(avgAccuracy*100).toFixed(1)}%\n`;
    report += `- **Avg Latency:** ${avgLatency.toFixed(2)}ms\n`;
    report += `- **KB Hit Rate:** ${(avgKBHitRate*100).toFixed(1)}%\n\n`;

    report += `## Scenarios\n\n`;
    for (const scenarioReport of reports) {
      report += `### ${scenarioReport.scenario}\n\n`;
      report += `- **Website:** ${scenarioReport.website}\n`;
      report += `- **Accuracy:** ${(scenarioReport.summary.accuracy*100).toFixed(1)}%\n`;
      report += `- **Avg Latency:** ${scenarioReport.summary.avgLatency.toFixed(2)}ms\n`;
      report += `- **KB Hit Rate:** ${(scenarioReport.summary.kbHitRate*100).toFixed(1)}%\n\n`;

      report += `| Element | Expected | Actual | Confidence | Source | Latency | Result |\n`;
      report += `|---------|----------|--------|------------|--------|---------|--------|\n`;

      for (const result of scenarioReport.results) {
        report += `| ${result.element.context} | ${result.element.expectedLabel} | ${result.actual.label} | ${result.actual.confidence.toFixed(2)} | ${result.actual.source} | ${result.performance.latency.toFixed(2)}ms | ${result.passed ? '✓' : '✗'} |\n`;
      }
      report += `\n`;
    }

    return report;
  }
}
