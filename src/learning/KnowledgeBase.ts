/**
 * KnowledgeBase - Pattern storage and retrieval with CVL indexing
 *
 * Features:
 * - Fast CVL-based lookup (O(1) for exact matches)
 * - Fuzzy matching with edit distance
 * - Domain and framework-specific boosting
 * - Persistent storage (JSON)
 * - Usage tracking
 *
 * Performance target: < 0.2ms lookup
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { promises as fsPromises } from 'fs';
import { join } from 'path';
import type { Pattern, PatternMatch, KnowledgeBaseStats, SearchOptions } from '../types/Pattern';
import type { SceneGraph, Context } from '../types/SceneGraph';

export class KnowledgeBase {
  private patterns: Pattern[] = [];
  private cvlIndex: Map<string, Pattern[]> = new Map();
  private domainIndex: Map<string, Pattern[]> = new Map();
  private frameworkIndex: Map<string, Pattern[]> = new Map();
  private labelIndex: Map<string, Pattern[]> = new Map();
  private storagePath: string;
  private persistTimer: NodeJS.Timeout | null = null;
  private persistPromise: Promise<void> = Promise.resolve();

  constructor(storagePath?: string) {
    this.storagePath = storagePath || join(__dirname, '../../data/learned_patterns.json');
    this.load();
  }

  /**
   * Find matching patterns for CVL sequence
   */
  findMatches(cvl: string, context?: Context, options: SearchOptions = {}): PatternMatch[] {
    const matches: PatternMatch[] = [];

    // 1. Exact CVL match (highest priority)
    const exactMatches = this.cvlIndex.get(cvl) || [];
    for (const pattern of exactMatches) {
      if (this.shouldIncludePattern(pattern, options)) {
        matches.push({
          pattern,
          similarity: 1.0,
          distance: 0,
          matchType: 'exact'
        });
      }
    }

    // 2. Fuzzy CVL match (edit distance < 3)
    const fuzzyMatches = this.findFuzzyMatches(cvl, options);
    matches.push(...fuzzyMatches);

    // 3. Domain-specific boost
    if (context?.domain) {
      const domainPatterns = this.domainIndex.get(context.domain) || [];
      for (const pattern of domainPatterns) {
        if (!matches.find(m => m.pattern.id === pattern.id) && this.shouldIncludePattern(pattern, options)) {
          const distance = this.tokenEditDistance(cvl, pattern.cvl);
          if (distance <= 5) { // More lenient for domain matches
            const cvlTokens = cvl.split(' ').filter(t => t);
            const patternTokens = pattern.cvl.split(' ').filter(t => t);
            matches.push({
              pattern,
              similarity: 1 - (distance / Math.max(cvlTokens.length, patternTokens.length)),
              distance,
              matchType: 'domain'
            });
          }
        }
      }
    }

    // 4. Framework-specific boost
    if (context?.framework) {
      const frameworkPatterns = this.frameworkIndex.get(context.framework) || [];
      for (const pattern of frameworkPatterns) {
        if (!matches.find(m => m.pattern.id === pattern.id) && this.shouldIncludePattern(pattern, options)) {
          const distance = this.tokenEditDistance(cvl, pattern.cvl);
          if (distance <= 5) {
            const cvlTokens = cvl.split(' ').filter(t => t);
            const patternTokens = pattern.cvl.split(' ').filter(t => t);
            matches.push({
              pattern,
              similarity: 1 - (distance / Math.max(cvlTokens.length, patternTokens.length)),
              distance,
              matchType: 'framework'
            });
          }
        }
      }
    }

    // 5. Sort by similarity (descending) and limit results
    matches.sort((a, b) => b.similarity - a.similarity);

    const maxResults = options.maxResults || 10;
    return matches.slice(0, maxResults);
  }

  /**
   * Find fuzzy matches using edit distance with early termination optimization
   */
  private findFuzzyMatches(cvl: string, options: SearchOptions): PatternMatch[] {
    const matches: PatternMatch[] = [];
    const maxDistance = 3;
    const cvlTokens = cvl.split(' ').filter(t => t);

    for (const pattern of this.patterns) {
      if (!this.shouldIncludePattern(pattern, options)) continue;

      const patternTokens = pattern.cvl.split(' ').filter(t => t);

      // Early termination: if token count difference > maxDistance, skip
      // This avoids expensive edit distance calculation
      const tokenCountDiff = Math.abs(cvlTokens.length - patternTokens.length);
      if (tokenCountDiff > maxDistance) {
        continue;
      }

      const distance = this.tokenEditDistance(cvl, pattern.cvl);
      if (distance > 0 && distance <= maxDistance) {
        const similarity = 1 - (distance / Math.max(cvlTokens.length, patternTokens.length));
        matches.push({
          pattern,
          similarity,
          distance,
          matchType: 'fuzzy'
        });
      }
    }

    return matches;
  }

  /**
   * Calculate edit distance on tokens (not characters)
   */
  private tokenEditDistance(a: string, b: string): number {
    const tokensA = a.split(' ').filter(t => t);
    const tokensB = b.split(' ').filter(t => t);

    const matrix: number[][] = [];

    // Initialize matrix
    for (let i = 0; i <= tokensB.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= tokensA.length; j++) {
      matrix[0][j] = j;
    }

    // Fill matrix
    for (let i = 1; i <= tokensB.length; i++) {
      for (let j = 1; j <= tokensA.length; j++) {
        if (tokensB[i - 1] === tokensA[j - 1]) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }

    return matrix[tokensB.length][tokensA.length];
  }

  /**
   * Calculate edit distance (Levenshtein distance) on characters
   */
  private editDistance(a: string, b: string): number {
    const matrix: number[][] = [];

    // Initialize matrix
    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }

    // Fill matrix
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }

    return matrix[b.length][a.length];
  }

  /**
   * Check if pattern should be included based on options
   */
  private shouldIncludePattern(pattern: Pattern, options: SearchOptions): boolean {
    if (options.minConfidence && pattern.confidence < options.minConfidence) {
      return false;
    }

    if (!options.includeUnvalidated && pattern.metadata?.validated === false) {
      return false;
    }

    return true;
  }

  /**
   * Learn new pattern
   */
  learn(cvl: string, label: string, confidence: number, sceneGraph: SceneGraph, context?: Context): Pattern {
    const pattern: Pattern = {
      id: this.generateId(),
      cvl,
      label,
      confidence,
      sceneGraph,
      domain: context?.domain || this.extractDomain(sceneGraph),
      framework: sceneGraph.framework?.name,
      learnedFrom: 'claude',
      timestamp: Date.now(),
      usageCount: 0,
      metadata: {
        url: context?.url,
        validated: true
      }
    };

    this.addPattern(pattern);
    this.persistDebounced();

    return pattern;
  }

  /**
   * Add pattern to knowledge base
   */
  addPattern(pattern: Pattern): void {
    this.patterns.push(pattern);
    this.updateIndices(pattern);
  }

  /**
   * Update pattern usage count
   */
  incrementUsage(patternId: string): void {
    const pattern = this.patterns.find(p => p.id === patternId);
    if (pattern) {
      pattern.usageCount++;
      this.persistDebounced();
    }
  }

  /**
   * Update indices for fast lookup
   */
  private updateIndices(pattern: Pattern): void {
    // CVL index
    if (!this.cvlIndex.has(pattern.cvl)) {
      this.cvlIndex.set(pattern.cvl, []);
    }
    this.cvlIndex.get(pattern.cvl)!.push(pattern);

    // Domain index
    if (pattern.domain) {
      if (!this.domainIndex.has(pattern.domain)) {
        this.domainIndex.set(pattern.domain, []);
      }
      this.domainIndex.get(pattern.domain)!.push(pattern);
    }

    // Framework index
    if (pattern.framework) {
      if (!this.frameworkIndex.has(pattern.framework)) {
        this.frameworkIndex.set(pattern.framework, []);
      }
      this.frameworkIndex.get(pattern.framework)!.push(pattern);
    }

    // Label index
    if (!this.labelIndex.has(pattern.label)) {
      this.labelIndex.set(pattern.label, []);
    }
    this.labelIndex.get(pattern.label)!.push(pattern);
  }

  /**
   * Rebuild all indices
   */
  private rebuildIndices(): void {
    this.cvlIndex.clear();
    this.domainIndex.clear();
    this.frameworkIndex.clear();
    this.labelIndex.clear();

    for (const pattern of this.patterns) {
      this.updateIndices(pattern);
    }
  }

  /**
   * Extract domain from scene graph or URL
   */
  private extractDomain(sceneGraph: SceneGraph): string {
    // Try to extract from metadata or use 'unknown'
    return 'unknown';
  }

  /**
   * Generate unique pattern ID
   */
  private generateId(): string {
    return `pattern_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get statistics
   */
  getStats(): KnowledgeBaseStats {
    const patternsByLabel: { [label: string]: number } = {};
    const patternsByDomain: { [domain: string]: number } = {};
    const patternsByFramework: { [framework: string]: number } = {};
    const patternsBySource: { [source: string]: number } = {};

    let totalUsage = 0;

    for (const pattern of this.patterns) {
      // By label
      patternsByLabel[pattern.label] = (patternsByLabel[pattern.label] || 0) + 1;

      // By domain
      patternsByDomain[pattern.domain] = (patternsByDomain[pattern.domain] || 0) + 1;

      // By framework
      if (pattern.framework) {
        patternsByFramework[pattern.framework] = (patternsByFramework[pattern.framework] || 0) + 1;
      }

      // By source
      patternsBySource[pattern.learnedFrom] = (patternsBySource[pattern.learnedFrom] || 0) + 1;

      totalUsage += pattern.usageCount;
    }

    return {
      totalPatterns: this.patterns.length,
      patternsByLabel,
      patternsByDomain,
      patternsByFramework,
      patternsBySource,
      avgUsageCount: this.patterns.length > 0 ? totalUsage / this.patterns.length : 0,
      lastUpdated: Date.now()
    };
  }

  /**
   * Get patterns by label
   */
  getPatternsByLabel(label: string): Pattern[] {
    return this.labelIndex.get(label) || [];
  }

  /**
   * Get all patterns
   */
  getAllPatterns(): Pattern[] {
    return [...this.patterns];
  }

  /**
   * Clear all patterns
   */
  clear(): void {
    this.patterns = [];
    this.rebuildIndices();
    this.persistDebounced();
  }

  /**
   * Load patterns from storage
   */
  private load(): void {
    try {
      if (existsSync(this.storagePath)) {
        const data = readFileSync(this.storagePath, 'utf-8');
        const parsed = JSON.parse(data);

        if (Array.isArray(parsed)) {
          this.patterns = parsed;
        } else if (parsed.patterns) {
          this.patterns = parsed.patterns;
        }

        this.rebuildIndices();
      }
    } catch (error) {
      console.warn('Failed to load knowledge base:', error);
      this.patterns = [];
    }
  }

  /**
   * Persist patterns to storage (synchronous - for backward compatibility)
   */
  persist(): void {
    try {
      const data = {
        version: '1.0',
        lastUpdated: Date.now(),
        patterns: this.patterns
      };

      writeFileSync(this.storagePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Failed to persist knowledge base:', error);
    }
  }

  /**
   * Persist patterns to storage asynchronously (non-blocking)
   */
  private async persistAsync(): Promise<void> {
    try {
      const data = {
        version: '1.0',
        lastUpdated: Date.now(),
        patterns: this.patterns
      };

      await fsPromises.writeFile(
        this.storagePath,
        JSON.stringify(data, null, 2),
        'utf-8'
      );
    } catch (error) {
      console.error('Failed to persist knowledge base:', error);
      throw error;
    }
  }

  /**
   * Persist with debouncing to avoid excessive writes
   * Debounces writes by 1 second - multiple rapid calls result in single write
   */
  private persistDebounced(): void {
    // Clear existing timer
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
    }

    // Schedule new write after 1 second of inactivity
    this.persistTimer = setTimeout(() => {
      this.persistPromise = this.persistPromise
        .then(() => this.persistAsync())
        .catch(error => {
          console.error('Debounced persist failed:', error);
        });
    }, 1000);
  }

  /**
   * Flush any pending writes immediately
   */
  async flush(): Promise<void> {
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    await this.persistPromise;
    await this.persistAsync();
  }

  /**
   * Import patterns from array
   */
  import(patterns: Pattern[]): void {
    for (const pattern of patterns) {
      this.addPattern(pattern);
    }
    this.persistDebounced();
  }

  /**
   * Export patterns to array
   */
  export(): Pattern[] {
    return this.getAllPatterns();
  }
}
