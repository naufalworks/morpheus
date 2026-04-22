#!/usr/bin/env tsx

/**
 * MORPHEUS Test Results Analysis Script
 *
 * Analyzes test results from test-results/ directory and generates:
 * - Console summary with metrics
 * - Markdown report with tables
 * - CSV export for spreadsheet analysis
 * - Recommendations for improvements
 */

import * as fs from 'fs';
import * as path from 'path';
import type { LearningResult, LearningMetrics } from './src/types/Learning';
import type { Pattern } from './src/types/Pattern';

interface TestResult {
  timestamp: number;
  site: string;
  url: string;
  element: string;
  result: LearningResult;
  expected?: string;
  correct?: boolean;
}

interface TestRun {
  runId: string;
  timestamp: number;
  results: TestResult[];
  metadata?: {
    version?: string;
    config?: any;
  };
}

interface AnalysisMetrics {
  // Accuracy
  totalTests: number;
  correctPredictions: number;
  incorrectPredictions: number;
  accuracy: number;

  // Latency
  avgLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  minLatency: number;
  maxLatency: number;

  // Knowledge Base
  kbHits: number;
  claudeCalls: number;
  kbHitRate: number;
  patternsLearned: number;

  // Cost
  totalCost: number;
  avgCostPerClassification: number;

  // Errors
  errorRate: number;
  errors: Array<{ site: string; element: string; error: string }>;

  // By Site
  bySite: Map<string, SiteMetrics>;

  // By Label
  byLabel: Map<string, LabelMetrics>;

  // Framework Detection
  frameworkDetection: Map<string, number>;
}

interface SiteMetrics {
  site: string;
  totalTests: number;
  accuracy: number;
  avgLatency: number;
  kbHitRate: number;
  patternsLearned: number;
  errors: number;
}

interface LabelMetrics {
  label: string;
  totalTests: number;
  accuracy: number;
  avgConfidence: number;
  kbHitRate: number;
}

class ResultsAnalyzer {
  private resultsDir: string;
  private testRuns: TestRun[] = [];

  constructor(resultsDir: string = './test-results') {
    this.resultsDir = resultsDir;
  }

  async loadResults(): Promise<void> {
    if (!fs.existsSync(this.resultsDir)) {
      throw new Error(`Results directory not found: ${this.resultsDir}`);
    }

    const files = fs.readdirSync(this.resultsDir)
      .filter(f => f.endsWith('.json') && !f.startsWith('analysis-'));

    if (files.length === 0) {
      throw new Error('No test result files found');
    }

    console.log(`Loading ${files.length} test result files...`);

    for (const file of files) {
      const filePath = path.join(this.resultsDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(content);

      // Handle both single run and array of results
      if (Array.isArray(data)) {
        this.testRuns.push({
          runId: file.replace('.json', ''),
          timestamp: Date.now(),
          results: data
        });
      } else {
        this.testRuns.push(data);
      }
    }

    console.log(`Loaded ${this.testRuns.length} test runs`);
  }

  analyze(): AnalysisMetrics {
    const allResults: TestResult[] = [];

    for (const run of this.testRuns) {
      allResults.push(...run.results);
    }

    if (allResults.length === 0) {
      throw new Error('No test results to analyze');
    }

    // Calculate latency percentiles
    const latencies = allResults.map(r => r.result.latency).sort((a, b) => a - b);
    const p50 = this.percentile(latencies, 50);
    const p95 = this.percentile(latencies, 95);
    const p99 = this.percentile(latencies, 99);

    // Calculate accuracy
    const withExpected = allResults.filter(r => r.expected !== undefined);
    const correct = withExpected.filter(r => r.correct === true).length;
    const accuracy = withExpected.length > 0 ? correct / withExpected.length : 0;

    // KB vs Claude
    const kbHits = allResults.filter(r => r.result.source === 'knowledge_base').length;
    const claudeCalls = allResults.filter(r => r.result.source === 'claude_teacher').length;
    const kbHitRate = allResults.length > 0 ? kbHits / allResults.length : 0;

    // Patterns learned
    const patternsLearned = allResults.filter(r => r.result.learned === true).length;

    // Cost
    const totalCost = allResults.reduce((sum, r) => sum + (r.result.cost || 0), 0);
    const avgCost = allResults.length > 0 ? totalCost / allResults.length : 0;

    // Errors (low confidence or failed)
    const errors = allResults
      .filter(r => r.result.confidence < 0.5 || r.correct === false)
      .map(r => ({
        site: r.site,
        element: r.element,
        error: r.correct === false ? 'Incorrect prediction' : 'Low confidence'
      }));

    // By site metrics
    const bySite = this.calculateSiteMetrics(allResults);

    // By label metrics
    const byLabel = this.calculateLabelMetrics(allResults);

    // Framework detection
    const frameworkDetection = new Map<string, number>();
    for (const result of allResults) {
      const framework = (result.result as any).framework || 'unknown';
      frameworkDetection.set(framework, (frameworkDetection.get(framework) || 0) + 1);
    }

    return {
      totalTests: allResults.length,
      correctPredictions: correct,
      incorrectPredictions: withExpected.length - correct,
      accuracy,
      avgLatency: latencies.reduce((a, b) => a + b, 0) / latencies.length,
      p50Latency: p50,
      p95Latency: p95,
      p99Latency: p99,
      minLatency: Math.min(...latencies),
      maxLatency: Math.max(...latencies),
      kbHits,
      claudeCalls,
      kbHitRate,
      patternsLearned,
      totalCost,
      avgCostPerClassification: avgCost,
      errorRate: allResults.length > 0 ? errors.length / allResults.length : 0,
      errors,
      bySite,
      byLabel,
      frameworkDetection
    };
  }

  private calculateSiteMetrics(results: TestResult[]): Map<string, SiteMetrics> {
    const bySite = new Map<string, SiteMetrics>();

    const sites = [...new Set(results.map(r => r.site))];

    for (const site of sites) {
      const siteResults = results.filter(r => r.site === site);
      const withExpected = siteResults.filter(r => r.expected !== undefined);
      const correct = withExpected.filter(r => r.correct === true).length;
      const kbHits = siteResults.filter(r => r.result.source === 'knowledge_base').length;
      const patternsLearned = siteResults.filter(r => r.result.learned === true).length;
      const errors = siteResults.filter(r => r.result.confidence < 0.5 || r.correct === false).length;

      bySite.set(site, {
        site,
        totalTests: siteResults.length,
        accuracy: withExpected.length > 0 ? correct / withExpected.length : 0,
        avgLatency: siteResults.reduce((sum, r) => sum + r.result.latency, 0) / siteResults.length,
        kbHitRate: siteResults.length > 0 ? kbHits / siteResults.length : 0,
        patternsLearned,
        errors
      });
    }

    return bySite;
  }

  private calculateLabelMetrics(results: TestResult[]): Map<string, LabelMetrics> {
    const byLabel = new Map<string, LabelMetrics>();

    const labels = [...new Set(results.map(r => r.result.label))];

    for (const label of labels) {
      const labelResults = results.filter(r => r.result.label === label);
      const withExpected = labelResults.filter(r => r.expected !== undefined);
      const correct = withExpected.filter(r => r.correct === true).length;
      const kbHits = labelResults.filter(r => r.result.source === 'knowledge_base').length;

      byLabel.set(label, {
        label,
        totalTests: labelResults.length,
        accuracy: withExpected.length > 0 ? correct / withExpected.length : 0,
        avgConfidence: labelResults.reduce((sum, r) => sum + r.result.confidence, 0) / labelResults.length,
        kbHitRate: labelResults.length > 0 ? kbHits / labelResults.length : 0
      });
    }

    return byLabel;
  }

  private percentile(sorted: number[], p: number): number {
    const index = (p / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;

    if (lower === upper) return sorted[lower];
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  }

  printConsoleReport(metrics: AnalysisMetrics): void {
    console.log('\n' + '='.repeat(80));
    console.log('MORPHEUS TEST RESULTS ANALYSIS');
    console.log('='.repeat(80));

    // Overall metrics
    console.log('\n📊 OVERALL METRICS');
    console.log('-'.repeat(80));
    console.log(`Total Tests:           ${metrics.totalTests}`);
    if (metrics.correctPredictions + metrics.incorrectPredictions > 0) {
      console.log(`Accuracy:              ${this.formatPercent(metrics.accuracy)} (${metrics.correctPredictions}/${metrics.correctPredictions + metrics.incorrectPredictions})`);
    }
    console.log(`Error Rate:            ${this.formatPercent(metrics.errorRate)}`);

    // Latency
    console.log('\n⚡ LATENCY');
    console.log('-'.repeat(80));
    console.log(`Average:               ${this.formatLatency(metrics.avgLatency)}`);
    console.log(`P50:                   ${this.formatLatency(metrics.p50Latency)}`);
    console.log(`P95:                   ${this.formatLatency(metrics.p95Latency)}`);
    console.log(`P99:                   ${this.formatLatency(metrics.p99Latency)}`);
    console.log(`Min:                   ${this.formatLatency(metrics.minLatency)}`);
    console.log(`Max:                   ${this.formatLatency(metrics.maxLatency)}`);

    // Knowledge Base
    console.log('\n🧠 KNOWLEDGE BASE');
    console.log('-'.repeat(80));
    console.log(`KB Hits:               ${metrics.kbHits} (${this.formatPercent(metrics.kbHitRate)})`);
    console.log(`Claude Calls:          ${metrics.claudeCalls} (${this.formatPercent(1 - metrics.kbHitRate)})`);
    console.log(`Patterns Learned:      ${metrics.patternsLearned}`);

    // Cost
    console.log('\n💰 COST');
    console.log('-'.repeat(80));
    console.log(`Total Cost:            $${metrics.totalCost.toFixed(4)}`);
    console.log(`Avg per Classification: $${metrics.avgCostPerClassification.toFixed(6)}`);
    console.log(`Projected Monthly:     $${(metrics.avgCostPerClassification * 100000).toFixed(2)} (100k classifications)`);

    // Top sites
    console.log('\n🌐 TOP SITES BY TESTS');
    console.log('-'.repeat(80));
    const topSites = [...metrics.bySite.values()]
      .sort((a, b) => b.totalTests - a.totalTests)
      .slice(0, 10);

    for (const site of topSites) {
      console.log(`${site.site.padEnd(30)} ${site.totalTests.toString().padStart(5)} tests  ` +
        `Acc: ${this.formatPercent(site.accuracy).padStart(6)}  ` +
        `KB: ${this.formatPercent(site.kbHitRate).padStart(6)}  ` +
        `Learned: ${site.patternsLearned.toString().padStart(3)}`);
    }

    // Top labels
    console.log('\n🏷️  TOP LABELS');
    console.log('-'.repeat(80));
    const topLabels = [...metrics.byLabel.values()]
      .sort((a, b) => b.totalTests - a.totalTests)
      .slice(0, 10);

    for (const label of topLabels) {
      console.log(`${label.label.padEnd(30)} ${label.totalTests.toString().padStart(5)} tests  ` +
        `Acc: ${this.formatPercent(label.accuracy).padStart(6)}  ` +
        `Conf: ${label.avgConfidence.toFixed(2).padStart(4)}  ` +
        `KB: ${this.formatPercent(label.kbHitRate).padStart(6)}`);
    }

    // Framework detection
    if (metrics.frameworkDetection.size > 0) {
      console.log('\n🔧 FRAMEWORK DETECTION');
      console.log('-'.repeat(80));
      for (const [framework, count] of [...metrics.frameworkDetection.entries()].sort((a, b) => b[1] - a[1])) {
        console.log(`${framework.padEnd(20)} ${count.toString().padStart(5)} (${this.formatPercent(count / metrics.totalTests)})`);
      }
    }

    // Errors
    if (metrics.errors.length > 0) {
      console.log('\n❌ ERRORS (Top 10)');
      console.log('-'.repeat(80));
      for (const error of metrics.errors.slice(0, 10)) {
        console.log(`${error.site.padEnd(30)} ${error.element.padEnd(30)} ${error.error}`);
      }
    }

    console.log('\n' + '='.repeat(80));
  }

  generateMarkdownReport(metrics: AnalysisMetrics): string {
    const timestamp = new Date().toISOString();

    let md = `# MORPHEUS Test Results Analysis\n\n`;
    md += `**Generated:** ${timestamp}\n`;
    md += `**Total Tests:** ${metrics.totalTests}\n\n`;

    md += `## Overall Metrics\n\n`;
    md += `| Metric | Value |\n`;
    md += `|--------|-------|\n`;
    md += `| Total Tests | ${metrics.totalTests} |\n`;
    if (metrics.correctPredictions + metrics.incorrectPredictions > 0) {
      md += `| Accuracy | ${this.formatPercent(metrics.accuracy)} (${metrics.correctPredictions}/${metrics.correctPredictions + metrics.incorrectPredictions}) |\n`;
    }
    md += `| Error Rate | ${this.formatPercent(metrics.errorRate)} |\n`;
    md += `| KB Hit Rate | ${this.formatPercent(metrics.kbHitRate)} |\n`;
    md += `| Patterns Learned | ${metrics.patternsLearned} |\n\n`;

    md += `## Latency\n\n`;
    md += `| Metric | Value |\n`;
    md += `|--------|-------|\n`;
    md += `| Average | ${this.formatLatency(metrics.avgLatency)} |\n`;
    md += `| P50 | ${this.formatLatency(metrics.p50Latency)} |\n`;
    md += `| P95 | ${this.formatLatency(metrics.p95Latency)} |\n`;
    md += `| P99 | ${this.formatLatency(metrics.p99Latency)} |\n`;
    md += `| Min | ${this.formatLatency(metrics.minLatency)} |\n`;
    md += `| Max | ${this.formatLatency(metrics.maxLatency)} |\n\n`;

    md += `## Cost\n\n`;
    md += `| Metric | Value |\n`;
    md += `|--------|-------|\n`;
    md += `| Total Cost | $${metrics.totalCost.toFixed(4)} |\n`;
    md += `| Avg per Classification | $${metrics.avgCostPerClassification.toFixed(6)} |\n`;
    md += `| Projected Monthly (100k) | $${(metrics.avgCostPerClassification * 100000).toFixed(2)} |\n\n`;

    md += `## By Site\n\n`;
    md += `| Site | Tests | Accuracy | Avg Latency | KB Hit Rate | Learned | Errors |\n`;
    md += `|------|-------|----------|-------------|-------------|---------|--------|\n`;
    const topSites = [...metrics.bySite.values()].sort((a, b) => b.totalTests - a.totalTests);
    for (const site of topSites) {
      md += `| ${site.site} | ${site.totalTests} | ${this.formatPercent(site.accuracy)} | ${this.formatLatency(site.avgLatency)} | ${this.formatPercent(site.kbHitRate)} | ${site.patternsLearned} | ${site.errors} |\n`;
    }
    md += `\n`;

    md += `## By Label\n\n`;
    md += `| Label | Tests | Accuracy | Avg Confidence | KB Hit Rate |\n`;
    md += `|-------|-------|----------|----------------|-------------|\n`;
    const topLabels = [...metrics.byLabel.values()].sort((a, b) => b.totalTests - a.totalTests);
    for (const label of topLabels) {
      md += `| ${label.label} | ${label.totalTests} | ${this.formatPercent(label.accuracy)} | ${label.avgConfidence.toFixed(2)} | ${this.formatPercent(label.kbHitRate)} |\n`;
    }
    md += `\n`;

    if (metrics.frameworkDetection.size > 0) {
      md += `## Framework Detection\n\n`;
      md += `| Framework | Count | Percentage |\n`;
      md += `|-----------|-------|------------|\n`;
      for (const [framework, count] of [...metrics.frameworkDetection.entries()].sort((a, b) => b[1] - a[1])) {
        md += `| ${framework} | ${count} | ${this.formatPercent(count / metrics.totalTests)} |\n`;
      }
      md += `\n`;
    }

    md += `## Recommendations\n\n`;
    md += this.generateRecommendations(metrics);

    return md;
  }

  generateRecommendations(metrics: AnalysisMetrics): string {
    let rec = '';

    // Accuracy recommendations
    if (metrics.accuracy < 0.90 && metrics.correctPredictions + metrics.incorrectPredictions > 0) {
      rec += `### Accuracy Improvement\n\n`;
      rec += `- Current accuracy: ${this.formatPercent(metrics.accuracy)} (target: 95%)\n`;
      rec += `- Review incorrect predictions and add missing CVL tokens\n`;
      rec += `- Analyze low-confidence predictions (< 0.85)\n`;
      rec += `- Consider domain-specific pattern boosting\n\n`;
    }

    // Latency recommendations
    if (metrics.p95Latency > 500) {
      rec += `### Latency Optimization\n\n`;
      rec += `- P95 latency: ${this.formatLatency(metrics.p95Latency)} (target: < 500ms)\n`;
      rec += `- Optimize KB lookup with better indexing\n`;
      rec += `- Consider caching frequently accessed patterns\n`;
      rec += `- Profile slow classifications\n\n`;
    }

    // KB hit rate recommendations
    if (metrics.kbHitRate < 0.85) {
      rec += `### Knowledge Base Coverage\n\n`;
      rec += `- KB hit rate: ${this.formatPercent(metrics.kbHitRate)} (target: 90%)\n`;
      rec += `- Increase pattern learning from Claude\n`;
      rec += `- Bootstrap more common patterns\n`;
      rec += `- Review fuzzy matching threshold\n\n`;
    }

    // Site-specific recommendations
    const problematicSites = [...metrics.bySite.values()]
      .filter(s => s.accuracy < 0.80 || s.errors > 5)
      .sort((a, b) => a.accuracy - b.accuracy);

    if (problematicSites.length > 0) {
      rec += `### Problematic Sites\n\n`;
      for (const site of problematicSites.slice(0, 5)) {
        rec += `- **${site.site}**: Accuracy ${this.formatPercent(site.accuracy)}, ${site.errors} errors\n`;
      }
      rec += `\nReview these sites for missing patterns or framework-specific issues.\n\n`;
    }

    // Label-specific recommendations
    const problematicLabels = [...metrics.byLabel.values()]
      .filter(l => l.accuracy < 0.80 || l.avgConfidence < 0.70)
      .sort((a, b) => a.accuracy - b.accuracy);

    if (problematicLabels.length > 0) {
      rec += `### Problematic Labels\n\n`;
      for (const label of problematicLabels.slice(0, 5)) {
        rec += `- **${label.label}**: Accuracy ${this.formatPercent(label.accuracy)}, Avg Confidence ${label.avgConfidence.toFixed(2)}\n`;
      }
      rec += `\nConsider adding more specific CVL tokens for these labels.\n\n`;
    }

    // Cost recommendations
    const projectedMonthlyCost = metrics.avgCostPerClassification * 100000;
    if (projectedMonthlyCost > 5) {
      rec += `### Cost Optimization\n\n`;
      rec += `- Projected monthly cost: $${projectedMonthlyCost.toFixed(2)} (target: < $3)\n`;
      rec += `- Increase KB hit rate to reduce Claude calls\n`;
      rec += `- Consider using cheaper model for simple cases\n`;
      rec += `- Implement confidence-based model selection\n\n`;
    }

    if (rec === '') {
      rec = 'All metrics are within target ranges. Continue monitoring.\n\n';
    }

    return rec;
  }

  exportCSV(metrics: AnalysisMetrics): string {
    let csv = 'Site,Tests,Accuracy,Avg Latency (ms),KB Hit Rate,Patterns Learned,Errors\n';

    for (const site of metrics.bySite.values()) {
      csv += `${site.site},${site.totalTests},${site.accuracy.toFixed(4)},${site.avgLatency.toFixed(2)},${site.kbHitRate.toFixed(4)},${site.patternsLearned},${site.errors}\n`;
    }

    return csv;
  }

  private formatPercent(value: number): string {
    return `${(value * 100).toFixed(1)}%`;
  }

  private formatLatency(ms: number): string {
    if (ms < 1) return `${(ms * 1000).toFixed(0)}μs`;
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  }

  async run(): Promise<void> {
    try {
      await this.loadResults();
      const metrics = this.analyze();

      // Console report
      this.printConsoleReport(metrics);

      // Markdown report
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const mdPath = path.join(this.resultsDir, `analysis-${timestamp}.md`);
      const mdContent = this.generateMarkdownReport(metrics);
      fs.writeFileSync(mdPath, mdContent);
      console.log(`\n✅ Markdown report saved to: ${mdPath}`);

      // CSV export
      const csvPath = path.join(this.resultsDir, `analysis-${timestamp}.csv`);
      const csvContent = this.exportCSV(metrics);
      fs.writeFileSync(csvPath, csvContent);
      console.log(`✅ CSV export saved to: ${csvPath}`);

    } catch (error) {
      console.error('❌ Analysis failed:', error);
      process.exit(1);
    }
  }
}

// Main execution
if (require.main === module) {
  const analyzer = new ResultsAnalyzer();
  analyzer.run();
}

export { ResultsAnalyzer, AnalysisMetrics, TestResult, TestRun };
