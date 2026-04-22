/**
 * Weekly Validation Checkpoint System
 *
 * Automated weekly validation to track accuracy improvements during 6-8 week deep fix.
 * Runs 200-sample validation, calculates metrics, compares with previous week, generates report.
 *
 * Usage: npm run validate:weekly
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { CVLEncoder } from '../src/core/CVLEncoder';
import { SceneGraphGenerator } from '../src/core/SceneGraphGenerator';
import { KnowledgeBase } from '../src/learning/KnowledgeBase';

interface TrainingSample {
  label: string;
  image: string;
  text: string;
  classes: string;
  attributes: string;
  domain: string;
  type: string;
  confidence: number;
}

interface WeeklyMetrics {
  week: number;
  date: string;

  // Accuracy
  overallAccuracy: number;
  loginAccuracy: number;
  signupAccuracy: number;
  buttonAccuracy: number;
  footerLinkAccuracy: number;
  navigationLinkAccuracy: number;

  // Context usage
  xFtrUsage: number;
  xHdrUsage: number;
  xNavUsage: number;

  // KB quality
  patternCount: number;
  avgConfidence: number;
  conflictCount: number;

  // Performance
  avgLatency: number;
  kbHitRate: number;

  // Progress
  targetAccuracy: number;
  onTrack: boolean;

  // Detailed breakdown
  correctCount: number;
  totalCount: number;
  errorsByType: Record<string, number>;
  accuracyByLabel: Record<string, { correct: number; total: number; accuracy: number }>;
}

interface ValidationResult {
  sample: TrainingSample;
  predicted: string;
  expected: string;
  correct: boolean;
  cvl: string;
  confidence: number;
  latency: number;
  source: 'kb' | 'claude';
}

const WEEKLY_TARGETS = [
  { week: 1, target: 0.83, description: 'Baseline (current)' },
  { week: 2, target: 0.85, description: 'After SceneGraphGenerator fixes' },
  { week: 3, target: 0.88, description: 'After KB bootstrap' },
  { week: 4, target: 0.90, description: 'After KB expansion' },
  { week: 5, target: 0.91, description: 'After pattern matching improvements' },
  { week: 6, target: 0.92, description: 'After refinement' },
  { week: 7, target: 0.93, description: 'Buffer for fixes' },
  { week: 8, target: 0.94, description: 'Buffer for fixes' }
];

class WeeklyValidator {
  private encoder: CVLEncoder;
  private kb: KnowledgeBase;
  private resultsDir: string;
  private weeklyDir: string;

  constructor() {
    this.encoder = new CVLEncoder();
    this.kb = new KnowledgeBase();
    this.resultsDir = join(__dirname, '../test-results');
    this.weeklyDir = join(this.resultsDir, 'weekly');

    if (!existsSync(this.weeklyDir)) {
      mkdirSync(this.weeklyDir, { recursive: true });
    }
  }

  /**
   * Load training samples with stratified sampling
   */
  private loadSamples(count: number = 200): TrainingSample[] {
    const trainPath = join(__dirname, '../../data/training_samples.jsonl');

    if (!existsSync(trainPath)) {
      throw new Error(`Training data not found at ${trainPath}`);
    }

    const content = readFileSync(trainPath, 'utf-8');
    const allSamples = content.trim().split('\n').map(line => JSON.parse(line));

    // Stratified sampling by label
    const byLabel = new Map<string, TrainingSample[]>();
    for (const sample of allSamples) {
      if (!byLabel.has(sample.label)) {
        byLabel.set(sample.label, []);
      }
      byLabel.get(sample.label)!.push(sample);
    }

    // Sample proportionally from each label
    const samples: TrainingSample[] = [];
    const labels = Array.from(byLabel.keys());
    const samplesPerLabel = Math.ceil(count / labels.length);

    for (const label of labels) {
      const labelSamples = byLabel.get(label)!;
      const sampled = this.randomSample(labelSamples, Math.min(samplesPerLabel, labelSamples.length));
      samples.push(...sampled);
    }

    return this.randomSample(samples, count);
  }

  private randomSample<T>(array: T[], count: number): T[] {
    const shuffled = [...array].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  /**
   * Create mock scene graph from training sample
   */
  private createSceneGraph(sample: TrainingSample): any {
    const text = sample.text || '';
    const classes = sample.classes.split(' ').filter(c => c.length > 0);
    const attrs = JSON.parse(sample.attributes || '{}');
    const id = attrs.id || undefined;

    // Infer parent and containerType from classes and domain
    // Priority order: nav > footer > form > modal > header (nav is most specific)
    let parent = 'div';
    let containerType: string | undefined = undefined;
    let parentChain: string[] = [];

    const classStr = sample.classes.toLowerCase();
    if (classStr.includes('nav') || classStr.includes('menu')) {
      parent = 'nav';
      containerType = 'nav';
      parentChain = ['nav', 'header', 'body'];
    } else if (classStr.includes('footer') || classStr.includes('ftr')) {
      parent = 'footer';
      containerType = 'footer';
      parentChain = ['footer', 'div', 'body'];
    } else if (classStr.includes('form')) {
      parent = 'form';
      containerType = 'form';
      parentChain = ['form', 'div', 'body'];
    } else if (classStr.includes('modal')) {
      parent = 'div';
      containerType = 'modal';
      parentChain = ['div', 'body'];
    } else if (classStr.includes('header') || classStr.includes('hdr')) {
      parent = 'header';
      containerType = 'header';
      parentChain = ['header', 'div', 'body'];
    }

    return {
      geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
      appearance: {
        backgroundColor: sample.label.includes('signup') ? '#007bff' : 'transparent',
        color: '#000',
        border: 'none',
        boxShadow: 'none',
        opacity: 1
      },
      content: {
        text,
        textLength: text.length,
        fontSize: 14,
        fontWeight: '400',
        hasIcon: false
      },
      structure: {
        tagName: sample.type || 'button',
        classes,
        parent,
        siblings: 3,
        depth: 8,
        id,
        role: undefined,
        containerType,
        parentChain
      },
      behavior: {
        clickable: true,
        hoverable: true,
        focusable: true,
        eventListeners: [],
        disabled: false
      }
    };
  }

  /**
   * Classify a sample using KB
   */
  private classify(sample: TrainingSample): ValidationResult {
    const startTime = Date.now();
    const sceneGraph = this.createSceneGraph(sample);
    const context = { url: `https://${sample.domain}`, domain: sample.domain };

    const cvlResult = this.encoder.encode(sceneGraph, context);
    const matches = this.kb.findMatches(cvlResult.raw, context, { minConfidence: 0.7, maxResults: 1 });

    const latency = Date.now() - startTime;

    let predicted = 'other';
    let confidence = 0;
    let source: 'kb' | 'claude' = 'kb';

    if (matches.length > 0) {
      predicted = matches[0].pattern.label;
      confidence = matches[0].similarity;
    }

    return {
      sample,
      predicted,
      expected: sample.label,
      correct: predicted === sample.label,
      cvl: cvlResult.raw,
      confidence,
      latency,
      source
    };
  }

  private extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return 'unknown';
    }
  }

  /**
   * Calculate weekly metrics from validation results
   */
  private calculateMetrics(results: ValidationResult[], week: number): WeeklyMetrics {
    const totalCount = results.length;
    const correctCount = results.filter(r => r.correct).length;
    const overallAccuracy = correctCount / totalCount;

    // Accuracy by label
    const accuracyByLabel: Record<string, { correct: number; total: number; accuracy: number }> = {};
    for (const result of results) {
      const label = result.expected;
      if (!accuracyByLabel[label]) {
        accuracyByLabel[label] = { correct: 0, total: 0, accuracy: 0 };
      }
      accuracyByLabel[label].total++;
      if (result.correct) {
        accuracyByLabel[label].correct++;
      }
    }
    for (const label in accuracyByLabel) {
      const stats = accuracyByLabel[label];
      stats.accuracy = stats.correct / stats.total;
    }

    // Specific label accuracies
    const loginAccuracy = accuracyByLabel['login_button']?.accuracy || 0;
    const signupAccuracy = accuracyByLabel['signup_button']?.accuracy || 0;
    const footerLinkAccuracy = accuracyByLabel['footer_link']?.accuracy || 0;
    const navigationLinkAccuracy = accuracyByLabel['navigation_link']?.accuracy || 0;

    // Button accuracy (all button types)
    const buttonLabels = Object.keys(accuracyByLabel).filter(l => l.includes('button'));
    const buttonResults = results.filter(r => buttonLabels.includes(r.expected));
    const buttonAccuracy = buttonResults.length > 0
      ? buttonResults.filter(r => r.correct).length / buttonResults.length
      : 0;

    // Context usage
    const footerLinks = results.filter(r => r.expected === 'footer_link');
    const xFtrUsage = footerLinks.length > 0
      ? footerLinks.filter(r => r.cvl.includes('X.FTR')).length / footerLinks.length
      : 0;

    const headerElements = results.filter(r => {
      const classStr = r.sample.classes.toLowerCase();
      return classStr.includes('header') || classStr.includes('hdr') || r.expected.includes('header');
    });
    const xHdrUsage = headerElements.length > 0
      ? headerElements.filter(r => r.cvl.includes('X.HDR')).length / headerElements.length
      : 0;

    const navElements = results.filter(r => {
      const classStr = r.sample.classes.toLowerCase();
      return classStr.includes('nav') || classStr.includes('menu') || r.expected === 'navigation_link';
    });
    const xNavUsage = navElements.length > 0
      ? navElements.filter(r => r.cvl.includes('X.NAV')).length / navElements.length
      : 0;

    // KB quality
    const kbStats = this.kb.getStats();
    const patternCount = kbStats.totalPatterns;
    const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;
    const conflictCount = 0; // TODO: Implement conflict detection in KB

    // Performance
    const avgLatency = results.reduce((sum, r) => sum + r.latency, 0) / results.length;
    const kbHitRate = results.filter(r => r.source === 'kb').length / results.length;

    // Progress tracking
    const targetAccuracy = WEEKLY_TARGETS.find(t => t.week === week)?.target || 0.92;
    const onTrack = overallAccuracy >= targetAccuracy - 0.02; // Allow 2% tolerance

    // Error analysis
    const errorsByType: Record<string, number> = {};
    for (const result of results) {
      if (!result.correct) {
        const errorType = `${result.expected} → ${result.predicted}`;
        errorsByType[errorType] = (errorsByType[errorType] || 0) + 1;
      }
    }

    return {
      week,
      date: new Date().toISOString().split('T')[0],
      overallAccuracy,
      loginAccuracy,
      signupAccuracy,
      buttonAccuracy,
      footerLinkAccuracy,
      navigationLinkAccuracy,
      xFtrUsage,
      xHdrUsage,
      xNavUsage,
      patternCount,
      avgConfidence,
      conflictCount,
      avgLatency,
      kbHitRate,
      targetAccuracy,
      onTrack,
      correctCount,
      totalCount,
      errorsByType,
      accuracyByLabel
    };
  }

  /**
   * Load previous week's metrics
   */
  private loadPreviousMetrics(week: number): WeeklyMetrics | null {
    const prevWeek = week - 1;
    if (prevWeek < 1) return null;

    const prevFile = join(this.weeklyDir, `week-${prevWeek}-metrics.json`);
    if (!existsSync(prevFile)) return null;

    try {
      const content = readFileSync(prevFile, 'utf-8');
      return JSON.parse(content);
    } catch {
      return null;
    }
  }

  /**
   * Generate alert messages
   */
  private generateAlerts(current: WeeklyMetrics, previous: WeeklyMetrics | null): string[] {
    const alerts: string[] = [];

    // Accuracy drop
    if (previous && current.overallAccuracy < previous.overallAccuracy) {
      alerts.push(`🚨 ALERT: Accuracy dropped from ${(previous.overallAccuracy * 100).toFixed(1)}% to ${(current.overallAccuracy * 100).toFixed(1)}%`);
    }

    // Behind target
    const gap = current.targetAccuracy - current.overallAccuracy;
    if (gap > 0.02) {
      alerts.push(`⚠️ ALERT: Behind target by ${(gap * 100).toFixed(1)}% (target: ${(current.targetAccuracy * 100).toFixed(1)}%, actual: ${(current.overallAccuracy * 100).toFixed(1)}%)`);
    }

    // Context usage not improving
    if (previous && current.xFtrUsage <= previous.xFtrUsage && current.xFtrUsage < 0.8) {
      alerts.push(`⚠️ ALERT: Context usage (X.FTR) not improving: ${(current.xFtrUsage * 100).toFixed(1)}% (target: 80%)`);
    }

    // KB quality degrading
    if (previous && current.avgConfidence < previous.avgConfidence - 0.05) {
      alerts.push(`⚠️ ALERT: KB confidence degrading: ${current.avgConfidence.toFixed(2)} → ${previous.avgConfidence.toFixed(2)}`);
    }

    // Conflict increase
    if (previous && current.conflictCount > previous.conflictCount * 1.5) {
      alerts.push(`⚠️ ALERT: KB conflicts increasing: ${previous.conflictCount} → ${current.conflictCount}`);
    }

    return alerts;
  }

  /**
   * Generate console report
   */
  private printReport(metrics: WeeklyMetrics, previous: WeeklyMetrics | null, alerts: string[]): void {
    console.log('\n' + '='.repeat(80));
    console.log(`MORPHEUS Weekly Validation - Week ${metrics.week}`);
    console.log('='.repeat(80) + '\n');

    console.log(`Date: ${metrics.date}`);
    console.log(`Target: ${(metrics.targetAccuracy * 100).toFixed(1)}%`);
    console.log(`Status: ${metrics.onTrack ? '✅ ON TRACK' : '⚠️ OFF TRACK'}\n`);

    // Overall accuracy
    console.log('OVERALL ACCURACY');
    console.log('-'.repeat(80));
    console.log(`Current:  ${(metrics.overallAccuracy * 100).toFixed(1)}% (${metrics.correctCount}/${metrics.totalCount})`);
    if (previous) {
      const change = metrics.overallAccuracy - previous.overallAccuracy;
      const arrow = change > 0 ? '↑' : change < 0 ? '↓' : '→';
      console.log(`Previous: ${(previous.overallAccuracy * 100).toFixed(1)}% ${arrow} ${(Math.abs(change) * 100).toFixed(1)}%`);
    }
    console.log('');

    // Label-specific accuracy
    console.log('LABEL-SPECIFIC ACCURACY');
    console.log('-'.repeat(80));
    console.log(`Login:           ${(metrics.loginAccuracy * 100).toFixed(1)}% (target: 90%)`);
    console.log(`Signup:          ${(metrics.signupAccuracy * 100).toFixed(1)}% (target: 90%)`);
    console.log(`Buttons:         ${(metrics.buttonAccuracy * 100).toFixed(1)}% (target: 85%)`);
    console.log(`Footer Links:    ${(metrics.footerLinkAccuracy * 100).toFixed(1)}%`);
    console.log(`Nav Links:       ${(metrics.navigationLinkAccuracy * 100).toFixed(1)}%`);
    console.log('');

    // Context usage
    console.log('CONTEXT TOKEN USAGE');
    console.log('-'.repeat(80));
    console.log(`X.FTR (footer):  ${(metrics.xFtrUsage * 100).toFixed(1)}% (target: 80%)`);
    console.log(`X.HDR (header):  ${(metrics.xHdrUsage * 100).toFixed(1)}% (target: 80%)`);
    console.log(`X.NAV (nav):     ${(metrics.xNavUsage * 100).toFixed(1)}% (target: 80%)`);
    console.log('');

    // KB quality
    console.log('KNOWLEDGE BASE QUALITY');
    console.log('-'.repeat(80));
    console.log(`Patterns:        ${metrics.patternCount}`);
    console.log(`Avg Confidence:  ${metrics.avgConfidence.toFixed(2)}`);
    console.log(`Conflicts:       ${metrics.conflictCount}`);
    console.log('');

    // Performance
    console.log('PERFORMANCE');
    console.log('-'.repeat(80));
    console.log(`Avg Latency:     ${metrics.avgLatency.toFixed(2)}ms`);
    console.log(`KB Hit Rate:     ${(metrics.kbHitRate * 100).toFixed(1)}%`);
    console.log('');

    // Top errors
    console.log('TOP ERRORS');
    console.log('-'.repeat(80));
    const sortedErrors = Object.entries(metrics.errorsByType)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    for (const [errorType, count] of sortedErrors) {
      console.log(`${errorType}: ${count}`);
    }
    console.log('');

    // Alerts
    if (alerts.length > 0) {
      console.log('ALERTS');
      console.log('-'.repeat(80));
      for (const alert of alerts) {
        console.log(alert);
      }
      console.log('');
    }

    console.log('='.repeat(80) + '\n');
  }

  /**
   * Save metrics to file
   */
  private saveMetrics(metrics: WeeklyMetrics, results: ValidationResult[]): void {
    // Save metrics
    const metricsFile = join(this.weeklyDir, `week-${metrics.week}-metrics.json`);
    writeFileSync(metricsFile, JSON.stringify(metrics, null, 2));

    // Save detailed results
    const resultsFile = join(this.weeklyDir, `week-${metrics.week}-results.json`);
    writeFileSync(resultsFile, JSON.stringify(results, null, 2));

    console.log(`✅ Saved metrics to: ${metricsFile}`);
    console.log(`✅ Saved results to: ${resultsFile}\n`);
  }

  /**
   * Run weekly validation
   */
  async run(week: number): Promise<void> {
    console.log(`\n🚀 Starting Week ${week} Validation...\n`);

    // Load samples
    console.log('📊 Loading 200 stratified samples...');
    const samples = this.loadSamples(200);
    console.log(`✅ Loaded ${samples.length} samples\n`);

    // Run validation
    console.log('🔍 Running validation...');
    const results: ValidationResult[] = [];
    for (let i = 0; i < samples.length; i++) {
      const result = this.classify(samples[i]);
      results.push(result);

      if ((i + 1) % 50 === 0) {
        console.log(`   Progress: ${i + 1}/${samples.length}`);
      }
    }
    console.log(`✅ Validation complete\n`);

    // Calculate metrics
    console.log('📈 Calculating metrics...');
    const metrics = this.calculateMetrics(results, week);
    const previous = this.loadPreviousMetrics(week);
    const alerts = this.generateAlerts(metrics, previous);
    console.log(`✅ Metrics calculated\n`);

    // Save results
    this.saveMetrics(metrics, results);

    // Print report
    this.printReport(metrics, previous, alerts);

    // Update dashboard
    await this.updateDashboard(metrics, previous);
  }

  /**
   * Update dashboard markdown file
   */
  private async updateDashboard(current: WeeklyMetrics, previous: WeeklyMetrics | null): Promise<void> {
    const dashboardPath = join(__dirname, '../docs/VALIDATION_DASHBOARD.md');

    // Load all weekly metrics
    const allMetrics: WeeklyMetrics[] = [];
    for (let w = 1; w <= 8; w++) {
      const metricsFile = join(this.weeklyDir, `week-${w}-metrics.json`);
      if (existsSync(metricsFile)) {
        const content = readFileSync(metricsFile, 'utf-8');
        allMetrics.push(JSON.parse(content));
      }
    }

    // Generate dashboard content
    let content = '# MORPHEUS Weekly Validation Dashboard\n\n';
    content += `**Last Updated:** ${new Date().toISOString()}\n\n`;
    content += '---\n\n';

    // Progress table
    content += '## Weekly Progress\n\n';
    content += '| Week | Date | Target | Actual | Status | Change |\n';
    content += '|------|------|--------|--------|--------|--------|\n';

    for (const metrics of allMetrics) {
      const status = metrics.onTrack ? '🟢' : '🟡';
      const prevMetrics = allMetrics.find(m => m.week === metrics.week - 1);
      const change = prevMetrics
        ? `${metrics.overallAccuracy > prevMetrics.overallAccuracy ? '↑' : '↓'} ${(Math.abs(metrics.overallAccuracy - prevMetrics.overallAccuracy) * 100).toFixed(1)}%`
        : '-';

      content += `| ${metrics.week} | ${metrics.date} | ${(metrics.targetAccuracy * 100).toFixed(1)}% | ${(metrics.overallAccuracy * 100).toFixed(1)}% | ${status} | ${change} |\n`;
    }
    content += '\n';

    // Current status
    content += '## Current Status (Week ' + current.week + ')\n\n';
    content += `**Overall Accuracy:** ${(current.overallAccuracy * 100).toFixed(1)}% / ${(current.targetAccuracy * 100).toFixed(1)}% target\n\n`;
    content += `**Status:** ${current.onTrack ? '🟢 ON TRACK' : '🟡 OFF TRACK'}\n\n`;

    // Metrics breakdown
    content += '### Accuracy Metrics\n\n';
    content += '| Metric | Current | Target | Status |\n';
    content += '|--------|---------|--------|--------|\n';
    content += `| Overall | ${(current.overallAccuracy * 100).toFixed(1)}% | ${(current.targetAccuracy * 100).toFixed(1)}% | ${current.overallAccuracy >= current.targetAccuracy ? '✅' : '❌'} |\n`;
    content += `| Login | ${(current.loginAccuracy * 100).toFixed(1)}% | 90% | ${current.loginAccuracy >= 0.90 ? '✅' : '❌'} |\n`;
    content += `| Signup | ${(current.signupAccuracy * 100).toFixed(1)}% | 90% | ${current.signupAccuracy >= 0.90 ? '✅' : '❌'} |\n`;
    content += `| Buttons | ${(current.buttonAccuracy * 100).toFixed(1)}% | 85% | ${current.buttonAccuracy >= 0.85 ? '✅' : '❌'} |\n`;
    content += '\n';

    content += '### Context Usage\n\n';
    content += '| Token | Usage | Target | Status |\n';
    content += '|-------|-------|--------|--------|\n';
    content += `| X.FTR | ${(current.xFtrUsage * 100).toFixed(1)}% | 80% | ${current.xFtrUsage >= 0.80 ? '✅' : '❌'} |\n`;
    content += `| X.HDR | ${(current.xHdrUsage * 100).toFixed(1)}% | 80% | ${current.xHdrUsage >= 0.80 ? '✅' : '❌'} |\n`;
    content += `| X.NAV | ${(current.xNavUsage * 100).toFixed(1)}% | 80% | ${current.xNavUsage >= 0.80 ? '✅' : '❌'} |\n`;
    content += '\n';

    content += '### KB Quality\n\n';
    content += `- Patterns: ${current.patternCount}\n`;
    content += `- Avg Confidence: ${current.avgConfidence.toFixed(2)}\n`;
    content += `- Conflicts: ${current.conflictCount}\n\n`;

    // Trend chart (ASCII)
    content += '## Accuracy Trend\n\n';
    content += '```\n';
    const maxAccuracy = 1.0;
    const minAccuracy = 0.80;
    const chartHeight = 10;

    for (let i = chartHeight; i >= 0; i--) {
      const threshold = minAccuracy + (maxAccuracy - minAccuracy) * (i / chartHeight);
      let line = `${(threshold * 100).toFixed(0).padStart(3)}% |`;

      for (const metrics of allMetrics) {
        if (metrics.overallAccuracy >= threshold) {
          line += ' █';
        } else {
          line += '  ';
        }
      }
      content += line + '\n';
    }
    content += '     +' + '-'.repeat(allMetrics.length * 2) + '\n';
    content += '      ' + allMetrics.map(m => m.week).join(' ') + '\n';
    content += '```\n\n';

    // Top errors
    content += '## Top Errors (Week ' + current.week + ')\n\n';
    const sortedErrors = Object.entries(current.errorsByType)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    for (const [errorType, count] of sortedErrors) {
      content += `- ${errorType}: ${count}\n`;
    }
    content += '\n';

    // Recommendations
    content += '## Recommendations\n\n';
    if (!current.onTrack) {
      content += '⚠️ **OFF TRACK** - Immediate action required:\n\n';

      if (current.overallAccuracy < current.targetAccuracy - 0.02) {
        content += '1. Review and fix top error patterns\n';
        content += '2. Add more training examples for problematic labels\n';
      }

      if (current.xFtrUsage < 0.80) {
        content += '3. Improve SceneGraphGenerator context detection\n';
      }

      if (current.conflictCount > 10) {
        content += '4. Resolve KB pattern conflicts\n';
      }
    } else {
      content += '✅ **ON TRACK** - Continue current approach:\n\n';
      content += '1. Monitor accuracy trends\n';
      content += '2. Address remaining error patterns\n';
      content += '3. Expand KB coverage\n';
    }
    content += '\n';

    // Next steps
    content += '## Next Steps\n\n';
    const nextWeek = current.week + 1;
    const nextTarget = WEEKLY_TARGETS.find(t => t.week === nextWeek);

    if (nextTarget) {
      content += `**Week ${nextWeek} Target:** ${(nextTarget.target * 100).toFixed(1)}% (${nextTarget.description})\n\n`;
      content += `**Required Improvement:** ${((nextTarget.target - current.overallAccuracy) * 100).toFixed(1)}%\n\n`;
    }

    content += '---\n\n';
    content += `*Generated by weekly-validation.ts on ${new Date().toISOString()}*\n`;

    writeFileSync(dashboardPath, content);
    console.log(`✅ Updated dashboard: ${dashboardPath}\n`);
  }
}

// CLI
const args = process.argv.slice(2);
const week = args[0] ? parseInt(args[0]) : 1;

if (isNaN(week) || week < 1 || week > 8) {
  console.error('Usage: npm run validate:weekly [week]');
  console.error('Week must be between 1 and 8');
  process.exit(1);
}

const validator = new WeeklyValidator();
validator.run(week).catch(error => {
  console.error('Validation failed:', error);
  process.exit(1);
});
