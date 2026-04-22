/**
 * Test Utilities for MORPHEUS Real-World Testing
 *
 * Provides metrics aggregation, result formatting, progress tracking,
 * and error logging for comprehensive test analysis.
 */

import * as fs from 'fs';
import * as path from 'path';

export interface TestResult {
  siteName: string;
  category: string;
  url: string;
  elementType: string;
  selector: string;
  expectedLabel: string;
  actualLabel: string;
  confidence: number;
  source: 'kb' | 'claude' | 'error';
  latency: number;
  timestamp: string;
  success: boolean;
  error?: string;
  cvlTokens?: string;
  sceneGraph?: any;
}

export interface TestMetrics {
  totalTests: number;
  successCount: number;
  failureCount: number;
  errorCount: number;
  accuracy: number;
  avgLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  kbHitRate: number;
  claudeCallRate: number;
  byCategory: Record<string, CategoryMetrics>;
  byElementType: Record<string, ElementTypeMetrics>;
}

export interface CategoryMetrics {
  category: string;
  totalTests: number;
  successCount: number;
  accuracy: number;
  avgLatency: number;
}

export interface ElementTypeMetrics {
  elementType: string;
  totalTests: number;
  successCount: number;
  accuracy: number;
  avgLatency: number;
}

export interface ProgressTracker {
  current: number;
  total: number;
  startTime: number;
  estimatedTimeRemaining: number;
}

/**
 * Aggregate test results into comprehensive metrics
 */
export function aggregateMetrics(results: TestResult[]): TestMetrics {
  if (results.length === 0) {
    return {
      totalTests: 0,
      successCount: 0,
      failureCount: 0,
      errorCount: 0,
      accuracy: 0,
      avgLatency: 0,
      p50Latency: 0,
      p95Latency: 0,
      p99Latency: 0,
      kbHitRate: 0,
      claudeCallRate: 0,
      byCategory: {},
      byElementType: {},
    };
  }

  const totalTests = results.length;
  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success && !r.error).length;
  const errorCount = results.filter(r => r.error).length;
  const accuracy = (successCount / totalTests) * 100;

  // Latency calculations
  const latencies = results.map(r => r.latency).sort((a, b) => a - b);
  const avgLatency = latencies.reduce((sum, l) => sum + l, 0) / latencies.length;
  const p50Latency = percentile(latencies, 50);
  const p95Latency = percentile(latencies, 95);
  const p99Latency = percentile(latencies, 99);

  // Source distribution
  const kbCount = results.filter(r => r.source === 'kb').length;
  const claudeCount = results.filter(r => r.source === 'claude').length;
  const kbHitRate = (kbCount / totalTests) * 100;
  const claudeCallRate = (claudeCount / totalTests) * 100;

  // By category
  const byCategory: Record<string, CategoryMetrics> = {};
  const categories = [...new Set(results.map(r => r.category))];

  for (const category of categories) {
    const categoryResults = results.filter(r => r.category === category);
    const categorySuccess = categoryResults.filter(r => r.success).length;
    const categoryLatencies = categoryResults.map(r => r.latency);

    byCategory[category] = {
      category,
      totalTests: categoryResults.length,
      successCount: categorySuccess,
      accuracy: (categorySuccess / categoryResults.length) * 100,
      avgLatency: categoryLatencies.reduce((sum, l) => sum + l, 0) / categoryLatencies.length,
    };
  }

  // By element type
  const byElementType: Record<string, ElementTypeMetrics> = {};
  const elementTypes = [...new Set(results.map(r => r.elementType))];

  for (const elementType of elementTypes) {
    const typeResults = results.filter(r => r.elementType === elementType);
    const typeSuccess = typeResults.filter(r => r.success).length;
    const typeLatencies = typeResults.map(r => r.latency);

    byElementType[elementType] = {
      elementType,
      totalTests: typeResults.length,
      successCount: typeSuccess,
      accuracy: (typeSuccess / typeResults.length) * 100,
      avgLatency: typeLatencies.reduce((sum, l) => sum + l, 0) / typeLatencies.length,
    };
  }

  return {
    totalTests,
    successCount,
    failureCount,
    errorCount,
    accuracy,
    avgLatency,
    p50Latency,
    p95Latency,
    p99Latency,
    kbHitRate,
    claudeCallRate,
    byCategory,
    byElementType,
  };
}

/**
 * Calculate percentile from sorted array
 */
function percentile(sortedArray: number[], p: number): number {
  if (sortedArray.length === 0) return 0;
  const index = Math.ceil((p / 100) * sortedArray.length) - 1;
  return sortedArray[Math.max(0, index)];
}

/**
 * Format metrics as human-readable text
 */
export function formatMetrics(metrics: TestMetrics): string {
  const lines: string[] = [];

  lines.push('=== MORPHEUS Real-World Test Results ===\n');

  // Overall metrics
  lines.push('Overall Performance:');
  lines.push(`  Total Tests: ${metrics.totalTests}`);
  lines.push(`  Success: ${metrics.successCount} (${metrics.accuracy.toFixed(2)}%)`);
  lines.push(`  Failures: ${metrics.failureCount}`);
  lines.push(`  Errors: ${metrics.errorCount}`);
  lines.push('');

  // Latency metrics
  lines.push('Latency:');
  lines.push(`  Average: ${metrics.avgLatency.toFixed(2)}ms`);
  lines.push(`  P50: ${metrics.p50Latency.toFixed(2)}ms`);
  lines.push(`  P95: ${metrics.p95Latency.toFixed(2)}ms`);
  lines.push(`  P99: ${metrics.p99Latency.toFixed(2)}ms`);
  lines.push('');

  // Source distribution
  lines.push('Source Distribution:');
  lines.push(`  Knowledge Base: ${metrics.kbHitRate.toFixed(2)}%`);
  lines.push(`  Claude API: ${metrics.claudeCallRate.toFixed(2)}%`);
  lines.push('');

  // By category
  lines.push('Performance by Category:');
  Object.values(metrics.byCategory)
    .sort((a, b) => b.accuracy - a.accuracy)
    .forEach(cat => {
      lines.push(`  ${cat.category}:`);
      lines.push(`    Tests: ${cat.totalTests}`);
      lines.push(`    Accuracy: ${cat.accuracy.toFixed(2)}%`);
      lines.push(`    Avg Latency: ${cat.avgLatency.toFixed(2)}ms`);
    });
  lines.push('');

  // By element type
  lines.push('Performance by Element Type:');
  Object.values(metrics.byElementType)
    .sort((a, b) => b.accuracy - a.accuracy)
    .forEach(type => {
      lines.push(`  ${type.elementType}:`);
      lines.push(`    Tests: ${type.totalTests}`);
      lines.push(`    Accuracy: ${type.accuracy.toFixed(2)}%`);
      lines.push(`    Avg Latency: ${type.avgLatency.toFixed(2)}ms`);
    });

  return lines.join('\n');
}

/**
 * Format results as CSV
 */
export function formatAsCSV(results: TestResult[]): string {
  const headers = [
    'Site',
    'Category',
    'Element Type',
    'Expected Label',
    'Actual Label',
    'Confidence',
    'Source',
    'Latency (ms)',
    'Success',
    'Error',
    'Timestamp',
  ];

  const rows = results.map(r => [
    r.siteName,
    r.category,
    r.elementType,
    r.expectedLabel,
    r.actualLabel,
    r.confidence.toFixed(4),
    r.source,
    r.latency.toFixed(2),
    r.success ? 'YES' : 'NO',
    r.error || '',
    r.timestamp,
  ]);

  return [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');
}

/**
 * Create progress tracker
 */
export function createProgressTracker(total: number): ProgressTracker {
  return {
    current: 0,
    total,
    startTime: Date.now(),
    estimatedTimeRemaining: 0,
  };
}

/**
 * Update progress tracker
 */
export function updateProgress(tracker: ProgressTracker): void {
  tracker.current++;
  const elapsed = Date.now() - tracker.startTime;
  const avgTimePerTest = elapsed / tracker.current;
  const remaining = tracker.total - tracker.current;
  tracker.estimatedTimeRemaining = avgTimePerTest * remaining;
}

/**
 * Format progress as string
 */
export function formatProgress(tracker: ProgressTracker): string {
  const percentage = ((tracker.current / tracker.total) * 100).toFixed(1);
  const eta = formatDuration(tracker.estimatedTimeRemaining);
  return `[${tracker.current}/${tracker.total}] ${percentage}% - ETA: ${eta}`;
}

/**
 * Format duration in ms to human-readable string
 */
function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}m ${seconds}s`;
}

/**
 * Log error with context
 */
export function logError(
  siteName: string,
  elementType: string,
  error: Error | string,
  context?: any
): void {
  const timestamp = new Date().toISOString();
  const errorMessage = error instanceof Error ? error.message : error;
  const stack = error instanceof Error ? error.stack : undefined;

  console.error(`[${timestamp}] ERROR in ${siteName} (${elementType}):`);
  console.error(`  Message: ${errorMessage}`);
  if (stack) {
    console.error(`  Stack: ${stack}`);
  }
  if (context) {
    console.error(`  Context: ${JSON.stringify(context, null, 2)}`);
  }
}

/**
 * Export results to JSON file
 */
export function exportToJSON(
  results: TestResult[],
  metrics: TestMetrics,
  outputPath: string
): void {
  const data = {
    timestamp: new Date().toISOString(),
    summary: metrics,
    results,
  };

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
  console.log(`Results exported to: ${outputPath}`);
}

/**
 * Export results to CSV file
 */
export function exportToCSV(results: TestResult[], outputPath: string): void {
  const csv = formatAsCSV(results);

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(outputPath, csv);
  console.log(`CSV exported to: ${outputPath}`);
}

/**
 * Export metrics summary to text file
 */
export function exportMetricsSummary(metrics: TestMetrics, outputPath: string): void {
  const summary = formatMetrics(metrics);

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(outputPath, summary);
  console.log(`Summary exported to: ${outputPath}`);
}

/**
 * Find failed tests for manual review
 */
export function getFailedTests(results: TestResult[]): TestResult[] {
  return results.filter(r => !r.success);
}

/**
 * Find tests with low confidence
 */
export function getLowConfidenceTests(
  results: TestResult[],
  threshold: number = 0.85
): TestResult[] {
  return results.filter(r => r.confidence < threshold);
}

/**
 * Group results by category
 */
export function groupByCategory(results: TestResult[]): Record<string, TestResult[]> {
  const grouped: Record<string, TestResult[]> = {};

  for (const result of results) {
    if (!grouped[result.category]) {
      grouped[result.category] = [];
    }
    grouped[result.category].push(result);
  }

  return grouped;
}

/**
 * Group results by element type
 */
export function groupByElementType(results: TestResult[]): Record<string, TestResult[]> {
  const grouped: Record<string, TestResult[]> = {};

  for (const result of results) {
    if (!grouped[result.elementType]) {
      grouped[result.elementType] = [];
    }
    grouped[result.elementType].push(result);
  }

  return grouped;
}

/**
 * Calculate cost estimate based on Claude API calls
 */
export function estimateCost(results: TestResult[]): {
  claudeCalls: number;
  estimatedCost: number;
  costPerTest: number;
} {
  const claudeCalls = results.filter(r => r.source === 'claude').length;
  // Haiku 4.5: ~$0.0001 per call (rough estimate)
  const costPerCall = 0.0001;
  const estimatedCost = claudeCalls * costPerCall;
  const costPerTest = results.length > 0 ? estimatedCost / results.length : 0;

  return {
    claudeCalls,
    estimatedCost,
    costPerTest,
  };
}

/**
 * Generate comparison report between two test runs
 */
export function compareTestRuns(
  baseline: TestMetrics,
  current: TestMetrics
): string {
  const lines: string[] = [];

  lines.push('=== Test Run Comparison ===\n');

  lines.push('Accuracy:');
  lines.push(`  Baseline: ${baseline.accuracy.toFixed(2)}%`);
  lines.push(`  Current: ${current.accuracy.toFixed(2)}%`);
  lines.push(`  Change: ${(current.accuracy - baseline.accuracy).toFixed(2)}%`);
  lines.push('');

  lines.push('Latency (avg):');
  lines.push(`  Baseline: ${baseline.avgLatency.toFixed(2)}ms`);
  lines.push(`  Current: ${current.avgLatency.toFixed(2)}ms`);
  lines.push(`  Change: ${(current.avgLatency - baseline.avgLatency).toFixed(2)}ms`);
  lines.push('');

  lines.push('KB Hit Rate:');
  lines.push(`  Baseline: ${baseline.kbHitRate.toFixed(2)}%`);
  lines.push(`  Current: ${current.kbHitRate.toFixed(2)}%`);
  lines.push(`  Change: ${(current.kbHitRate - baseline.kbHitRate).toFixed(2)}%`);

  return lines.join('\n');
}
