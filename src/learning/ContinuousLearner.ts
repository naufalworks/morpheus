/**
 * ContinuousLearner - Automatic learning engine
 *
 * Orchestrates the continuous learning loop:
 * 1. Check Knowledge Base confidence
 * 2. If low, ask Claude Teacher
 * 3. Learn pattern automatically
 * 4. Store in Knowledge Base
 *
 * No manual retraining required - learns at runtime.
 *
 * Features:
 * - Automatic Claude fallback
 * - Pattern learning and storage
 * - Metrics tracking
 * - Cost monitoring
 */

import { KnowledgeBase } from './KnowledgeBase';
import { ClaudeTeacher } from './ClaudeTeacher';
import { ConfidenceEstimator } from '../core/ConfidenceEstimator';
import type { SceneGraph, Context } from '../types/SceneGraph';
import type { PatternMatch } from '../types/Pattern';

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

export interface ContinuousLearnerConfig {
  knowledgeBase?: KnowledgeBase;
  claudeTeacher?: ClaudeTeacher;
  confidenceEstimator?: ConfidenceEstimator;
  autoLearn?: boolean;
  minConfidenceToLearn?: number;
  minConfidenceToStore?: number;
  requireConfirmations?: number;
}

export class ContinuousLearner {
  private kb: KnowledgeBase;
  private teacher: ClaudeTeacher;
  private estimator: ConfidenceEstimator;
  private autoLearn: boolean;
  private minConfidenceToLearn: number;
  private minConfidenceToStore: number;
  private requireConfirmations: number;

  // Metrics
  private totalClassifications: number = 0;
  private kbHits: number = 0;
  private claudeCalls: number = 0;
  private patternsLearned: number = 0;
  private totalLatency: number = 0;

  constructor(config: ContinuousLearnerConfig = {}) {
    this.kb = config.knowledgeBase || new KnowledgeBase();
    this.teacher = config.claudeTeacher || new ClaudeTeacher();
    this.estimator = config.confidenceEstimator || new ConfidenceEstimator();
    this.autoLearn = config.autoLearn !== false; // Default true
    this.minConfidenceToLearn = config.minConfidenceToLearn || 0.80;
    this.minConfidenceToStore = config.minConfidenceToStore || 0.90;
    this.requireConfirmations = config.requireConfirmations || 2;
  }

  /**
   * Classify element with automatic learning
   */
  async classify(
    sceneGraph: SceneGraph,
    cvl: string,
    context?: Context
  ): Promise<LearningResult> {
    const startTime = Date.now();
    this.totalClassifications++;

    // Declare matches outside try block so it's accessible in catch
    let matches: PatternMatch[] = [];

    try {
      // 1. Try Knowledge Base first
      matches = this.kb.findMatches(cvl, context);
      const estimate = this.estimator.estimate(matches);

      // 2. High confidence - use KB
      if (!estimate.shouldUseClaude && estimate.bestMatch) {
        this.kbHits++;
        const latency = Date.now() - startTime;
        this.totalLatency += latency;

        // Increment usage count
        this.kb.incrementUsage(estimate.bestMatch.pattern.id);

        // Increment confirmations for exact matches
        if (estimate.bestMatch.matchType === 'exact') {
          const pattern = estimate.bestMatch.pattern;
          pattern.confirmations = (pattern.confirmations || 1) + 1;
        }

        return {
          label: estimate.bestMatch.pattern.label,
          confidence: estimate.confidence,
          source: 'knowledge_base',
          reasoning: estimate.reason,
          latency
        };
      }

      // 3. Low confidence - ask Claude
      this.claudeCalls++;
      const claudeResult = await this.teacher.classify(sceneGraph, cvl, context);
      const latency = Date.now() - startTime;
      this.totalLatency += latency;

      // 4. Learn pattern if confidence is high enough
      let learned = false;
      if (this.autoLearn && this.shouldLearnPattern(cvl, claudeResult.label, claudeResult.confidence, sceneGraph)) {
        this.kb.learn(
          cvl,
          claudeResult.label,
          claudeResult.confidence,
          sceneGraph,
          context
        );
        this.patternsLearned++;
        learned = true;
      }

      return {
        label: claudeResult.label,
        confidence: claudeResult.confidence,
        source: 'claude_teacher',
        reasoning: claudeResult.reasoning,
        learned,
        latency,
        cost: claudeResult.cost
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      this.totalLatency += latency;

      console.error('Classification failed:', error);

      // Fallback to best KB match if available
      if (matches && matches.length > 0) {
        const bestMatch = matches[0];
        return {
          label: bestMatch.pattern.label,
          confidence: bestMatch.similarity * 0.5, // Reduced confidence due to error
          source: 'knowledge_base',
          reasoning: `Fallback after Claude error: ${error}`,
          latency
        };
      }

      throw error;
    }
  }

  /**
   * Get learning metrics
   */
  getMetrics(): LearningMetrics {
    const teacherStats = this.teacher.getStats();

    return {
      totalClassifications: this.totalClassifications,
      kbHits: this.kbHits,
      claudeCalls: this.claudeCalls,
      patternsLearned: this.patternsLearned,
      totalCost: teacherStats.totalCost,
      avgLatency: this.totalClassifications > 0 ? this.totalLatency / this.totalClassifications : 0,
      kbHitRate: this.totalClassifications > 0 ? this.kbHits / this.totalClassifications : 0
    };
  }

  /**
   * Reset metrics
   */
  resetMetrics() {
    this.totalClassifications = 0;
    this.kbHits = 0;
    this.claudeCalls = 0;
    this.patternsLearned = 0;
    this.totalLatency = 0;
    this.teacher.resetStats();
  }

  /**
   * Get Knowledge Base
   */
  getKnowledgeBase(): KnowledgeBase {
    return this.kb;
  }

  /**
   * Get Claude Teacher
   */
  getClaudeTeacher(): ClaudeTeacher {
    return this.teacher;
  }

  /**
   * Get Confidence Estimator
   */
  getConfidenceEstimator(): ConfidenceEstimator {
    return this.estimator;
  }

  /**
   * Enable/disable auto-learning
   */
  setAutoLearn(enabled: boolean) {
    this.autoLearn = enabled;
  }

  /**
   * Set minimum confidence threshold for learning
   */
  setMinConfidenceToLearn(confidence: number) {
    this.minConfidenceToLearn = Math.max(0, Math.min(1, confidence));
  }

  /**
   * Validate if pattern should be learned and stored
   *
   * Applies quality checks:
   * 1. Confidence must be >= minConfidenceToStore (0.90)
   * 2. Check for existing patterns and handle confirmations
   * 3. Validate CVL quality (min 3 tokens, must have element type)
   * 4. Handle conflicting patterns (require 0.95+ confidence)
   *
   * @param cvl - CVL token sequence
   * @param label - Classification label
   * @param confidence - Confidence score from Claude
   * @param sceneGraph - Scene graph data
   * @returns true if pattern should be stored, false otherwise
   */
  private shouldLearnPattern(
    cvl: string,
    label: string,
    confidence: number,
    sceneGraph: SceneGraph
  ): boolean {
    // Rule 1: Confidence must be >= minConfidenceToStore
    if (confidence < this.minConfidenceToStore) {
      return false;
    }

    // Rule 2: Check if pattern already exists
    const existing = this.kb.findMatches(cvl, {});
    if (existing.length > 0) {
      const match = existing[0];

      // If exact match with same label, increment confirmation count
      if (match.pattern.cvl === cvl && match.pattern.label === label) {
        match.pattern.confirmations = (match.pattern.confirmations || 1) + 1;
        return false; // Don't create duplicate, just increment
      }

      // If exact match with different label, require very high confidence
      if (match.pattern.cvl === cvl && match.pattern.label !== label) {
        return confidence >= 0.95; // Conflict resolution
      }
    }

    // Rule 3: Validate CVL quality
    const tokens = cvl.split(' ').filter(t => t);
    if (tokens.length < 3) {
      return false; // Too few tokens, not distinctive
    }

    // Rule 4: Require element type token (E.*)
    if (!tokens.some(t => t.startsWith('E.'))) {
      return false; // Must have element type
    }

    return true;
  }
}
