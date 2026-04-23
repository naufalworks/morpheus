/**
 * Performance Measurement Harness
 * Measures real-world latency without Jest overhead
 */

import type { SceneGraph } from '../../src/types/SceneGraph';
import { KnowledgeBase } from '../../src/learning/KnowledgeBase';
import { CVLEncoder } from '../../src/core/CVLEncoder';

export interface PerformanceMetrics {
  p50: number;
  p95: number;
  p99: number;
  mean: number;
  min: number;
  max: number;
}

export interface AccuracyMetrics {
  accuracy: number;
  correct: number;
  total: number;
  errors: Array<{
    expected: string;
    actual: string;
    confidence: number;
    context: string;
  }>;
}

export interface KBMetrics {
  kbHitRate: number;
  claudeCallRate: number;
  kbHits: number;
  claudeCalls: number;
  totalElements: number;
}

export class PerformanceHarness {
  private knowledgeBase: KnowledgeBase;
  private cvlEncoder: CVLEncoder;

  constructor() {
    this.knowledgeBase = new KnowledgeBase();
    this.cvlEncoder = new CVLEncoder();
  }

  async measureRealLatency(sceneGraph: SceneGraph, iterations: number = 100): Promise<PerformanceMetrics> {
    const latencies: number[] = [];
    const cvl = this.cvlEncoder.encode(sceneGraph);

    // Warmup (avoid cold start bias)
    for (let i = 0; i < 10; i++) {
      this.knowledgeBase.findMatches(cvl.raw, undefined, { minConfidence: 0.5, maxResults: 5 });
    }

    // Actual measurement
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      this.knowledgeBase.findMatches(cvl.raw, undefined, { minConfidence: 0.5, maxResults: 5 });
      const end = performance.now();
      latencies.push(end - start);
    }

    return {
      p50: this.percentile(latencies, 50),
      p95: this.percentile(latencies, 95),
      p99: this.percentile(latencies, 99),
      mean: latencies.reduce((a, b) => a + b) / latencies.length,
      min: Math.min(...latencies),
      max: Math.max(...latencies)
    };
  }

  async measureKBHitRate(sceneGraphs: SceneGraph[]): Promise<KBMetrics> {
    let kbHits = 0;
    let claudeCalls = 0;

    for (const sceneGraph of sceneGraphs) {
      const cvl = this.cvlEncoder.encode(sceneGraph);
      const matches = this.knowledgeBase.findMatches(cvl.raw, undefined, { minConfidence: 0.5, maxResults: 5 });

      if (matches.length > 0) {
        kbHits++;
      } else {
        claudeCalls++;
      }
    }

    return {
      kbHitRate: kbHits / sceneGraphs.length,
      claudeCallRate: claudeCalls / sceneGraphs.length,
      kbHits,
      claudeCalls,
      totalElements: sceneGraphs.length
    };
  }

  async measureAccuracy(
    sceneGraphs: SceneGraph[],
    expectedLabels: string[],
    contexts: string[]
  ): Promise<AccuracyMetrics> {
    let correct = 0;
    const errors: AccuracyMetrics['errors'] = [];

    for (let i = 0; i < sceneGraphs.length; i++) {
      const cvl = this.cvlEncoder.encode(sceneGraphs[i]);
      const matches = this.knowledgeBase.findMatches(cvl.raw, undefined, { minConfidence: 0.5, maxResults: 5 });
      const result = matches.length > 0 ? matches[0].pattern.label : 'unknown';
      const confidence = matches.length > 0 ? matches[0].similarity : 0;
      const expected = expectedLabels[i];

      if (result === expected) {
        correct++;
      } else {
        errors.push({
          expected,
          actual: result,
          confidence,
          context: contexts[i]
        });
      }
    }

    return {
      accuracy: correct / sceneGraphs.length,
      correct,
      total: sceneGraphs.length,
      errors
    };
  }

  private percentile(values: number[], p: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[index];
  }
}

