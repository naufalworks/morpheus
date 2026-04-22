/**
 * ConfidenceEstimator - Determines when to use Claude vs Knowledge Base
 *
 * Analyzes pattern matches to estimate confidence in classification.
 * Low confidence (< 0.85) triggers Claude Teacher for better accuracy.
 *
 * Factors:
 * - Match type (exact > domain/framework > fuzzy)
 * - Similarity score
 * - Pattern usage count (higher = more reliable)
 * - Domain familiarity
 * - Pattern validation status
 */

import type { PatternMatch } from '../types/Pattern';

export interface ConfidenceEstimate {
  confidence: number;
  shouldUseClaude: boolean;
  reason: string;
  bestMatch?: PatternMatch;
}

export interface ConfidenceEstimatorConfig {
  threshold?: number;
  minUsageCount?: number;
  domainBoost?: number;
  frameworkBoost?: number;
}

export class ConfidenceEstimator {
  private threshold: number;
  private minUsageCount: number;
  private domainBoost: number;
  private frameworkBoost: number;

  constructor(config: ConfidenceEstimatorConfig = {}) {
    this.threshold = config.threshold || 0.85;
    this.minUsageCount = config.minUsageCount || 3;
    this.domainBoost = config.domainBoost || 0.05;
    this.frameworkBoost = config.frameworkBoost || 0.03;
  }

  /**
   * Estimate confidence from pattern matches
   */
  estimate(matches: PatternMatch[]): ConfidenceEstimate {
    // No matches = low confidence
    if (matches.length === 0) {
      return {
        confidence: 0,
        shouldUseClaude: true,
        reason: 'No matching patterns found in Knowledge Base'
      };
    }

    // Get best match
    const bestMatch = matches[0];

    // Calculate base confidence from similarity
    let confidence = bestMatch.similarity;

    // Adjust by match type
    switch (bestMatch.matchType) {
      case 'exact':
        confidence *= 1.0; // No adjustment for exact match
        break;
      case 'domain':
        confidence *= 0.95; // Slight penalty for domain match
        confidence += this.domainBoost; // But add domain boost
        break;
      case 'framework':
        confidence *= 0.95; // Slight penalty for framework match
        confidence += this.frameworkBoost; // But add framework boost
        break;
      case 'fuzzy':
        confidence *= 0.90; // Penalty for fuzzy match
        break;
    }

    // Boost confidence if pattern is well-used
    if (bestMatch.pattern.usageCount >= this.minUsageCount) {
      const usageBoost = Math.min(0.1, bestMatch.pattern.usageCount * 0.01);
      confidence += usageBoost;
    }

    // Penalty if pattern is unvalidated
    if (bestMatch.pattern.metadata?.validated === false) {
      confidence *= 0.85;
    }

    // Penalty if pattern confidence is low
    if (bestMatch.pattern.confidence < 0.90) {
      confidence *= bestMatch.pattern.confidence;
    }

    // Clamp to [0, 1]
    confidence = Math.max(0, Math.min(1, confidence));

    // Determine if Claude should be used
    const shouldUseClaude = confidence < this.threshold;

    // Generate reason
    const reason = this.generateReason(bestMatch, confidence, shouldUseClaude);

    return {
      confidence,
      shouldUseClaude,
      reason,
      bestMatch
    };
  }

  /**
   * Generate human-readable reason
   */
  private generateReason(match: PatternMatch, confidence: number, shouldUseClaude: boolean): string {
    if (shouldUseClaude) {
      const reasons: string[] = [];

      if (match.matchType === 'fuzzy') {
        reasons.push('fuzzy match');
      }

      if (match.similarity < 0.90) {
        reasons.push(`low similarity (${match.similarity.toFixed(2)})`);
      }

      if (match.pattern.usageCount < this.minUsageCount) {
        reasons.push(`low usage count (${match.pattern.usageCount})`);
      }

      if (match.pattern.metadata?.validated === false) {
        reasons.push('unvalidated pattern');
      }

      if (match.pattern.confidence < 0.90) {
        reasons.push(`low pattern confidence (${match.pattern.confidence.toFixed(2)})`);
      }

      return `Low confidence (${confidence.toFixed(2)}): ${reasons.join(', ')}`;
    } else {
      return `High confidence (${confidence.toFixed(2)}): ${match.matchType} match with ${match.similarity.toFixed(2)} similarity`;
    }
  }

  /**
   * Update threshold
   */
  setThreshold(threshold: number) {
    this.threshold = Math.max(0, Math.min(1, threshold));
  }

  /**
   * Get current threshold
   */
  getThreshold(): number {
    return this.threshold;
  }
}
