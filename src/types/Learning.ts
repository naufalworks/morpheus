/**
 * Learning and classification types
 */

import type { SceneGraph } from './SceneGraph';
import type { Pattern } from './Pattern';

export interface ClassificationResult {
  label: string;
  confidence: number;
  reasoning?: string;
}

export interface ConfidenceEstimate {
  confidence: number;
  shouldUseClaude: boolean;
  reason: string;
  bestMatch?: {
    pattern: Pattern;
    similarity: number;
  };
}

export interface ClaudeTeacherConfig {
  apiUrl?: string;
  apiKey?: string;
  model?: string;
  timeout?: number;
}

export interface ClaudeResponse {
  label: string;
  confidence: number;
  reasoning: string;
  cost?: number;
}

export interface LearningResult {
  label: string;
  confidence: number;
  source: 'knowledge_base' | 'claude_teacher';
  reasoning?: string;
  learned?: boolean;
  latency: number;
  cost?: number;
}

export interface LearningMetrics {
  totalClassifications: number;
  kbHits: number;
  claudeCalls: number;
  patternsLearned: number;
  totalCost: number;
  avgLatency: number;
  kbHitRate: number;
}
