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
   *
   * Performs multi-stage matching with priority ordering:
   * 1. Exact CVL match (O(1) via index)
   * 2. Fuzzy match (edit distance ≤ 3)
   * 3. Domain-specific boost (edit distance ≤ 5)
   * 4. Framework-specific boost (edit distance ≤ 5)
   *
   * @param cvl - CVL token sequence to match (e.g., "E.BTN T.LOG C.BLU")
   * @param context - Optional context with domain and framework info
   * @param options - Search options (minConfidence, maxResults, includeUnvalidated)
   * @returns Array of pattern matches sorted by similarity (descending)
   *
   * @example
   * ```typescript
   * const matches = kb.findMatches(
   *   'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
   *   { domain: 'example.com', framework: 'react' },
   *   { minConfidence: 0.90, maxResults: 5 }
   * );
   * ```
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
   * Learn new pattern from Claude classification
   *
   * Creates a new pattern and stores it in the knowledge base with automatic
   * indexing. The pattern is persisted asynchronously with debouncing.
   *
   * @param cvl - CVL token sequence
   * @param label - Classification label (e.g., "login_button")
   * @param confidence - Confidence score from Claude (0-1)
   * @param sceneGraph - Scene graph data structure
   * @param context - Optional context with domain and URL
   * @returns The created pattern with generated ID
   *
   * @example
   * ```typescript
   * const pattern = kb.learn(
   *   'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
   *   'login_button',
   *   0.95,
   *   sceneGraph,
   *   { domain: 'example.com', url: 'https://example.com/login' }
   * );
   * ```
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
   *
   * Adds a pattern and updates all indices (CVL, domain, framework, label).
   * Does not trigger persistence - call persist() or persistDebounced() separately.
   *
   * @param pattern - Pattern to add
   */
  addPattern(pattern: Pattern): void {
    this.patterns.push(pattern);
    this.updateIndices(pattern);
  }

  /**
   * Update pattern usage count
   *
   * Increments the usage count for a pattern and triggers debounced persistence.
   * Usage counts are used for confidence boosting in pattern matching.
   *
   * @param patternId - ID of the pattern to update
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
   * Get statistics about the knowledge base
   *
   * Returns comprehensive statistics including pattern counts by label, domain,
   * framework, source, and average usage count.
   *
   * @returns Statistics object with pattern distribution and metrics
   *
   * @example
   * ```typescript
   * const stats = kb.getStats();
   * console.log(`Total patterns: ${stats.totalPatterns}`);
   * console.log(`Average usage: ${stats.avgUsageCount}`);
   * console.log(`Patterns by label:`, stats.patternsByLabel);
   * ```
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
   *
   * Retrieves all patterns with a specific classification label using the label index.
   *
   * @param label - Classification label to search for
   * @returns Array of patterns with the specified label
   *
   * @example
   * ```typescript
   * const loginButtons = kb.getPatternsByLabel('login_button');
   * ```
   */
  getPatternsByLabel(label: string): Pattern[] {
    return this.labelIndex.get(label) || [];
  }

  /**
   * Get all patterns
   *
   * Returns a copy of all patterns in the knowledge base.
   *
   * @returns Array of all patterns
   */
  getAllPatterns(): Pattern[] {
    return [...this.patterns];
  }

  /**
   * Clear all patterns
   *
   * Removes all patterns from the knowledge base, rebuilds indices, and triggers
   * debounced persistence.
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
   *
   * Writes patterns to disk synchronously. For production use, prefer
   * persistDebounced() which is non-blocking.
   *
   * @deprecated Use persistDebounced() for non-blocking writes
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
   *
   * Writes patterns to disk without blocking the event loop. Returns a promise
   * that resolves when the write completes.
   *
   * @returns Promise that resolves when write completes
   * @throws Error if write fails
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
   *
   * Debounces writes by 1 second - multiple rapid calls result in single write.
   * This is the recommended method for production use as it's non-blocking and
   * batches rapid successive operations.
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
   *
   * Cancels any pending debounced write and forces an immediate write to disk.
   * Useful for ensuring data is persisted before shutdown or in tests.
   *
   * @returns Promise that resolves when all pending writes complete
   *
   * @example
   * ```typescript
   * kb.learn('E.BTN T.LOG', 'login', 0.95, sceneGraph);
   * await kb.flush(); // Ensure write completes before continuing
   * ```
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
   *
   * Adds multiple patterns to the knowledge base and triggers debounced persistence.
   * Useful for bulk loading patterns from external sources.
   *
   * @param patterns - Array of patterns to import
   *
   * @example
   * ```typescript
   * const patterns = JSON.parse(fs.readFileSync('patterns.json', 'utf-8'));
   * kb.import(patterns);
   * ```
   */
  import(patterns: Pattern[]): void {
    for (const pattern of patterns) {
      this.addPattern(pattern);
    }
    this.persistDebounced();
  }

  /**
   * Export patterns to array
   *
   * Returns a copy of all patterns for export to external storage or analysis.
   *
   * @returns Array of all patterns
   *
   * @example
   * ```typescript
   * const patterns = kb.export();
   * fs.writeFileSync('backup.json', JSON.stringify(patterns, null, 2));
   * ```
   */
  export(): Pattern[] {
    return this.getAllPatterns();
  }
}
