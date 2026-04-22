/**
 * CVL Token Quality Validation Script
 *
 * Tests CVL encoding on 100+ training samples and measures:
 * - Token count distribution
 * - Token category coverage
 * - Context token usage
 * - Token diversity
 * - Quality score (0-100)
 */

import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { JSDOM } from 'jsdom';
import { SceneGraphGenerator } from '../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../src/core/CVLEncoder';

interface TrainingSample {
  image: string;
  text: string;
  classes: string;
  attributes: string;
  label: string;
  domain: string;
  type: string;
  confidence: number;
}

interface TokenMetrics {
  totalSamples: number;
  successfulEncodings: number;
  failedEncodings: number;

  // Token count distribution
  tokenCountDistribution: Map<number, number>;
  avgTokenCount: number;
  minTokenCount: number;
  maxTokenCount: number;

  // Token category coverage
  elementTokenCoverage: number; // % with E.*
  textTokenCoverage: number; // % with T.*
  colorTokenCoverage: number; // % with C.*
  shapeTokenCoverage: number; // % with S.*
  sizeTokenCoverage: number; // % with Z.*
  actionTokenCoverage: number; // % with A.*
  contextTokenCoverage: number; // % with X.*
  frameworkTokenCoverage: number; // % with F.*

  // Token patterns
  mostCommonSequences: Map<string, number>;
  mostCommonContextTokens: Map<string, number>;
  uniqueTokensUsed: Set<string>;

  // Quality score
  qualityScore: number;

  // Examples
  exampleEncodings: Array<{
    sample: TrainingSample;
    cvl: string;
    tokenCount: number;
  }>;
}

class CVLValidator {
  private sceneGraphGenerator: SceneGraphGenerator;
  private cvlEncoder: CVLEncoder;
  private dom: JSDOM;

  constructor() {
    this.sceneGraphGenerator = new SceneGraphGenerator();
    this.cvlEncoder = new CVLEncoder();

    // Create a minimal DOM environment
    this.dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
      url: 'http://localhost',
      pretendToBeVisual: true
    });

    // Set global window and document
    (global as any).window = this.dom.window;
    (global as any).document = this.dom.window.document;
  }

  /**
   * Load training samples
   */
  loadSamples(filePath: string, limit?: number): TrainingSample[] {
    const data = readFileSync(filePath, 'utf-8');
    const lines = data.trim().split('\n');
    const samples = lines.map(line => JSON.parse(line) as TrainingSample);

    return limit ? samples.slice(0, limit) : samples;
  }

  /**
   * Create DOM element from training sample
   */
  createElementFromSample(sample: TrainingSample): Element {
    const doc = this.dom.window.document;

    // Parse attributes
    let attrs: any = {};
    try {
      attrs = JSON.parse(sample.attributes);
    } catch (e) {
      attrs = {};
    }

    // Create element based on type
    let element: Element;

    switch (sample.type) {
      case 'button':
        element = doc.createElement('button');
        break;
      case 'link':
        element = doc.createElement('a');
        if (attrs.href) element.setAttribute('href', attrs.href);
        break;
      case 'input':
        element = doc.createElement('input');
        break;
      default:
        element = doc.createElement('div');
    }

    // Set text content
    if (sample.text) {
      element.textContent = sample.text;
    }

    // Set classes
    if (sample.classes) {
      element.className = sample.classes;
    }

    // Set attributes
    if (attrs.id) element.setAttribute('id', attrs.id);
    if (attrs.name) element.setAttribute('name', attrs.name);

    // Add to document body for proper DOM context
    doc.body.appendChild(element);

    return element;
  }

  /**
   * Validate CVL encoding on samples
   */
  validate(samples: TrainingSample[]): TokenMetrics {
    const metrics: TokenMetrics = {
      totalSamples: samples.length,
      successfulEncodings: 0,
      failedEncodings: 0,
      tokenCountDistribution: new Map(),
      avgTokenCount: 0,
      minTokenCount: Infinity,
      maxTokenCount: 0,
      elementTokenCoverage: 0,
      textTokenCoverage: 0,
      colorTokenCoverage: 0,
      shapeTokenCoverage: 0,
      sizeTokenCoverage: 0,
      actionTokenCoverage: 0,
      contextTokenCoverage: 0,
      frameworkTokenCoverage: 0,
      mostCommonSequences: new Map(),
      mostCommonContextTokens: new Map(),
      uniqueTokensUsed: new Set(),
      qualityScore: 0,
      exampleEncodings: []
    };

    let totalTokens = 0;
    let samplesWithE = 0;
    let samplesWithT = 0;
    let samplesWithC = 0;
    let samplesWithS = 0;
    let samplesWithZ = 0;
    let samplesWithA = 0;
    let samplesWithX = 0;
    let samplesWithF = 0;

    for (const sample of samples) {
      try {
        // Create element
        const element = this.createElementFromSample(sample);

        // Generate scene graph
        const sceneGraph = this.sceneGraphGenerator.generate(element);

        // Encode to CVL
        const cvlSequence = this.cvlEncoder.encode(sceneGraph);

        // Success
        metrics.successfulEncodings++;

        // Token count
        const tokenCount = cvlSequence.tokens.length;
        totalTokens += tokenCount;
        metrics.tokenCountDistribution.set(
          tokenCount,
          (metrics.tokenCountDistribution.get(tokenCount) || 0) + 1
        );
        metrics.minTokenCount = Math.min(metrics.minTokenCount, tokenCount);
        metrics.maxTokenCount = Math.max(metrics.maxTokenCount, tokenCount);

        // Token category coverage
        const tokens = cvlSequence.tokens;
        if (tokens.some(t => t.startsWith('E.'))) samplesWithE++;
        if (tokens.some(t => t.startsWith('T.'))) samplesWithT++;
        if (tokens.some(t => t.startsWith('C.'))) samplesWithC++;
        if (tokens.some(t => t.startsWith('S.'))) samplesWithS++;
        if (tokens.some(t => t.startsWith('Z.'))) samplesWithZ++;
        if (tokens.some(t => t.startsWith('A.'))) samplesWithA++;
        if (tokens.some(t => t.startsWith('X.'))) samplesWithX++;
        if (tokens.some(t => t.startsWith('F.'))) samplesWithF++;

        // Track unique tokens
        tokens.forEach(t => metrics.uniqueTokensUsed.add(t));

        // Track sequences
        const sequence = cvlSequence.raw;
        metrics.mostCommonSequences.set(
          sequence,
          (metrics.mostCommonSequences.get(sequence) || 0) + 1
        );

        // Track context tokens
        const contextToken = tokens.find(t => t.startsWith('X.'));
        if (contextToken) {
          metrics.mostCommonContextTokens.set(
            contextToken,
            (metrics.mostCommonContextTokens.get(contextToken) || 0) + 1
          );
        }

        // Save examples (first 10)
        if (metrics.exampleEncodings.length < 10) {
          metrics.exampleEncodings.push({
            sample,
            cvl: sequence,
            tokenCount
          });
        }

        // Clean up
        element.remove();

      } catch (error) {
        metrics.failedEncodings++;
        console.error(`Failed to encode sample: ${sample.label} - ${error}`);
      }
    }

    // Calculate averages and percentages
    metrics.avgTokenCount = totalTokens / metrics.successfulEncodings;
    metrics.elementTokenCoverage = (samplesWithE / metrics.successfulEncodings) * 100;
    metrics.textTokenCoverage = (samplesWithT / metrics.successfulEncodings) * 100;
    metrics.colorTokenCoverage = (samplesWithC / metrics.successfulEncodings) * 100;
    metrics.shapeTokenCoverage = (samplesWithS / metrics.successfulEncodings) * 100;
    metrics.sizeTokenCoverage = (samplesWithZ / metrics.successfulEncodings) * 100;
    metrics.actionTokenCoverage = (samplesWithA / metrics.successfulEncodings) * 100;
    metrics.contextTokenCoverage = (samplesWithX / metrics.successfulEncodings) * 100;
    metrics.frameworkTokenCoverage = (samplesWithF / metrics.successfulEncodings) * 100;

    // Calculate quality score
    metrics.qualityScore = this.calculateQualityScore(metrics);

    return metrics;
  }

  /**
   * Calculate quality score (0-100)
   */
  private calculateQualityScore(metrics: TokenMetrics): number {
    let score = 0;

    // Token count 4-6: +20 points
    if (metrics.avgTokenCount >= 4 && metrics.avgTokenCount <= 6) {
      score += 20;
    } else if (metrics.avgTokenCount >= 3 && metrics.avgTokenCount <= 7) {
      score += 10; // Partial credit
    }

    // Context token coverage >80%: +20 points
    if (metrics.contextTokenCoverage >= 80) {
      score += 20;
    } else if (metrics.contextTokenCoverage >= 70) {
      score += 15; // Partial credit
    } else if (metrics.contextTokenCoverage >= 60) {
      score += 10;
    }

    // Element token coverage 100%: +20 points
    if (metrics.elementTokenCoverage === 100) {
      score += 20;
    } else if (metrics.elementTokenCoverage >= 95) {
      score += 15; // Partial credit
    }

    // Text token coverage >30%: +20 points
    if (metrics.textTokenCoverage >= 30) {
      score += 20;
    } else if (metrics.textTokenCoverage >= 20) {
      score += 10; // Partial credit
    }

    // Token diversity >30 unique: +20 points
    if (metrics.uniqueTokensUsed.size >= 30) {
      score += 20;
    } else if (metrics.uniqueTokensUsed.size >= 20) {
      score += 10; // Partial credit
    }

    return score;
  }

  /**
   * Generate report
   */
  generateReport(metrics: TokenMetrics): string {
    let report = '# CVL Token Quality Report\n\n';
    report += `**Generated:** ${new Date().toISOString()}\n\n`;
    report += '---\n\n';

    // Summary
    report += '## Summary\n\n';
    report += `- **Total Samples:** ${metrics.totalSamples}\n`;
    report += `- **Successful Encodings:** ${metrics.successfulEncodings}\n`;
    report += `- **Failed Encodings:** ${metrics.failedEncodings}\n`;
    report += `- **Success Rate:** ${((metrics.successfulEncodings / metrics.totalSamples) * 100).toFixed(1)}%\n`;
    report += `- **Quality Score:** ${metrics.qualityScore}/100\n\n`;

    // Token count distribution
    report += '## Token Count Distribution\n\n';
    report += `- **Average:** ${metrics.avgTokenCount.toFixed(2)} tokens/element\n`;
    report += `- **Min:** ${metrics.minTokenCount} tokens\n`;
    report += `- **Max:** ${metrics.maxTokenCount} tokens\n\n`;

    report += '### Histogram\n\n';
    const sortedCounts = Array.from(metrics.tokenCountDistribution.entries()).sort((a, b) => a[0] - b[0]);
    for (const [count, frequency] of sortedCounts) {
      const percentage = (frequency / metrics.successfulEncodings) * 100;
      const bar = '█'.repeat(Math.round(percentage / 2));
      report += `${count} tokens: ${bar} ${frequency} (${percentage.toFixed(1)}%)\n`;
    }
    report += '\n';

    // Token category coverage
    report += '## Token Category Coverage\n\n';
    report += `- **E (Element):** ${metrics.elementTokenCoverage.toFixed(1)}% ${metrics.elementTokenCoverage === 100 ? '✅' : '⚠️'}\n`;
    report += `- **T (Text):** ${metrics.textTokenCoverage.toFixed(1)}% ${metrics.textTokenCoverage >= 30 ? '✅' : '⚠️'}\n`;
    report += `- **C (Color):** ${metrics.colorTokenCoverage.toFixed(1)}%\n`;
    report += `- **S (Shape):** ${metrics.shapeTokenCoverage.toFixed(1)}%\n`;
    report += `- **Z (Size):** ${metrics.sizeTokenCoverage.toFixed(1)}%\n`;
    report += `- **A (Action):** ${metrics.actionTokenCoverage.toFixed(1)}%\n`;
    report += `- **X (Context):** ${metrics.contextTokenCoverage.toFixed(1)}% ${metrics.contextTokenCoverage >= 70 ? '✅' : '⚠️'}\n`;
    report += `- **F (Framework):** ${metrics.frameworkTokenCoverage.toFixed(1)}%\n\n`;

    // Context token breakdown
    report += '## Context Token Usage\n\n';
    const sortedContextTokens = Array.from(metrics.mostCommonContextTokens.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    for (const [token, count] of sortedContextTokens) {
      const percentage = (count / metrics.successfulEncodings) * 100;
      report += `- **${token}:** ${count} (${percentage.toFixed(1)}%)\n`;
    }
    report += '\n';

    // Token diversity
    report += '## Token Diversity\n\n';
    report += `- **Unique Tokens Used:** ${metrics.uniqueTokensUsed.size} ${metrics.uniqueTokensUsed.size >= 30 ? '✅' : '⚠️'}\n`;
    report += `- **Tokens:** ${Array.from(metrics.uniqueTokensUsed).sort().join(', ')}\n\n`;

    // Most common sequences
    report += '## Most Common Token Sequences\n\n';
    const sortedSequences = Array.from(metrics.mostCommonSequences.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    for (const [sequence, count] of sortedSequences) {
      report += `- **${sequence}** (${count}x)\n`;
    }
    report += '\n';

    // Example encodings
    report += '## Example Encodings\n\n';
    for (const example of metrics.exampleEncodings) {
      report += `### ${example.sample.label} (${example.sample.type})\n\n`;
      const textPreview = example.sample.text.substring(0, 50);
      const ellipsis = example.sample.text.length > 50 ? '...' : '';
      report += `- **Text:** "${textPreview}${ellipsis}"\n`;
      report += `- **Domain:** ${example.sample.domain}\n`;
      report += `- **CVL:** \`${example.cvl}\`\n`;
      report += `- **Token Count:** ${example.tokenCount}\n\n`;
    }

    // Quality assessment
    report += '## Quality Assessment\n\n';

    // Token count
    if (metrics.avgTokenCount >= 4 && metrics.avgTokenCount <= 6) {
      report += '✅ **Token Count:** Optimal (4-6 tokens/element)\n';
    } else {
      report += `⚠️ **Token Count:** ${metrics.avgTokenCount.toFixed(2)} (target: 4-6)\n`;
    }

    // Context coverage
    if (metrics.contextTokenCoverage >= 80) {
      report += '✅ **Context Coverage:** Excellent (>80%)\n';
    } else if (metrics.contextTokenCoverage >= 70) {
      report += '✅ **Context Coverage:** Good (>70%)\n';
    } else {
      report += `⚠️ **Context Coverage:** ${metrics.contextTokenCoverage.toFixed(1)}% (target: >70%)\n`;
    }

    // Element coverage
    if (metrics.elementTokenCoverage === 100) {
      report += '✅ **Element Coverage:** Perfect (100%)\n';
    } else {
      report += `⚠️ **Element Coverage:** ${metrics.elementTokenCoverage.toFixed(1)}% (target: 100%)\n`;
    }

    // Token diversity
    if (metrics.uniqueTokensUsed.size >= 30) {
      report += '✅ **Token Diversity:** Excellent (>30 unique tokens)\n';
    } else {
      report += `⚠️ **Token Diversity:** ${metrics.uniqueTokensUsed.size} unique tokens (target: >30)\n`;
    }

    report += '\n';

    // Overall verdict
    report += '## Overall Verdict\n\n';
    if (metrics.qualityScore >= 80) {
      report += `✅ **PASS** - Quality score: ${metrics.qualityScore}/100\n\n`;
      report += 'CVL token quality meets all requirements. Ready for Phase 2.\n';
    } else {
      report += `⚠️ **NEEDS IMPROVEMENT** - Quality score: ${metrics.qualityScore}/100\n\n`;
      report += 'CVL token quality needs improvement before proceeding to Phase 2.\n';
    }

    return report;
  }
}

// Main execution
async function main() {
  console.log('CVL Token Quality Validation\n');
  console.log('Loading training samples...');

  const validator = new CVLValidator();
  const samplesPath = '/Users/azfar.naufal/Documents/flowhunter/data/training_samples.jsonl';
  const samples = validator.loadSamples(samplesPath);

  console.log(`Loaded ${samples.length} samples\n`);
  console.log('Validating CVL encodings...');

  const metrics = validator.validate(samples);

  console.log('\nGenerating report...');
  const report = validator.generateReport(metrics);

  // Save report
  const reportPath = '/Users/azfar.naufal/Documents/flowhunter/morpheus/docs/TOKEN_QUALITY_REPORT.md';
  writeFileSync(reportPath, report, 'utf-8');

  console.log(`\nReport saved to: ${reportPath}`);
  console.log(`\nQuality Score: ${metrics.qualityScore}/100`);

  // Print summary
  console.log('\n--- Summary ---');
  console.log(`Total Samples: ${metrics.totalSamples}`);
  console.log(`Successful: ${metrics.successfulEncodings}`);
  console.log(`Failed: ${metrics.failedEncodings}`);
  console.log(`Avg Token Count: ${metrics.avgTokenCount.toFixed(2)}`);
  console.log(`Context Coverage: ${metrics.contextTokenCoverage.toFixed(1)}%`);
  console.log(`Element Coverage: ${metrics.elementTokenCoverage.toFixed(1)}%`);
  console.log(`Unique Tokens: ${metrics.uniqueTokensUsed.size}`);
}

main().catch(console.error);
