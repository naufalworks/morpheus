/**
 * LSH Index
 *
 * Locality-Sensitive Hashing index for fast approximate nearest neighbor search.
 * Uses simple hash-based bucketing for O(log n) query time instead of O(n) linear search.
 */

import { CVLEmbedding } from './CVLEmbedding';

export interface LSHIndexOptions {
  numPerm?: number; // Number of hash functions (default: 128)
  threshold?: number; // Similarity threshold (default: 0.5)
}

export class LSHIndex {
  private buckets: Map<string, Set<string>>; // hash -> patternIds
  private embeddings: Map<string, Set<string>>; // patternId -> token set
  private cvlEmbedding: CVLEmbedding;
  private numPerm: number;
  private threshold: number;

  constructor(options: LSHIndexOptions = {}) {
    this.numPerm = options.numPerm || 128;
    this.threshold = options.threshold || 0.5;
    this.buckets = new Map();
    this.embeddings = new Map();
    this.cvlEmbedding = new CVLEmbedding();
  }

  /**
   * Insert a pattern into the LSH index
   */
  insert(patternId: string, cvl: string): void {
    // Convert CVL to token set
    const tokens = this.cvlToTokenSet(cvl);
    this.embeddings.set(patternId, tokens);

    // Generate hash signatures and insert into buckets
    const hashes = this.generateHashes(tokens);
    for (const hash of hashes) {
      if (!this.buckets.has(hash)) {
        this.buckets.set(hash, new Set());
      }
      this.buckets.get(hash)!.add(patternId);
    }
  }

  /**
   * Query for similar patterns
   */
  query(cvl: string, k: number = 10): string[] {
    // Convert CVL to token set
    const tokens = this.cvlToTokenSet(cvl);

    // Generate hash signatures
    const hashes = this.generateHashes(tokens);

    // Collect candidates from matching buckets
    const candidates = new Set<string>();
    for (const hash of hashes) {
      const bucket = this.buckets.get(hash);
      if (bucket) {
        for (const patternId of bucket) {
          candidates.add(patternId);
        }
      }
    }

    // If no candidates found via LSH, fall back to all patterns
    if (candidates.size === 0) {
      for (const patternId of this.embeddings.keys()) {
        candidates.add(patternId);
      }
    }

    // Score candidates by Jaccard similarity
    const scored: Array<{ id: string; score: number }> = [];
    for (const patternId of candidates) {
      const patternTokens = this.embeddings.get(patternId);
      if (patternTokens) {
        const score = this.jaccardSimilarity(tokens, patternTokens);
        if (score > 0) { // Only include patterns with some similarity
          scored.push({ id: patternId, score });
        }
      }
    }

    // Sort by score and return top-k
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, k).map(s => s.id);
  }

  /**
   * Generate hash signatures for token set
   */
  private generateHashes(tokens: Set<string>): string[] {
    const hashes: string[] = [];
    const tokenArray = Array.from(tokens);

    // Generate multiple hash signatures using different seeds
    for (let i = 0; i < Math.min(8, this.numPerm / 16); i++) {
      let minHash = Number.MAX_SAFE_INTEGER;

      for (const token of tokenArray) {
        const hash = this.hashToken(token, i);
        minHash = Math.min(minHash, hash);
      }

      hashes.push(`h${i}_${minHash}`);
    }

    return hashes;
  }

  /**
   * Hash a token with a seed
   */
  private hashToken(token: string, seed: number): number {
    let hash = seed;
    for (let i = 0; i < token.length; i++) {
      hash = ((hash << 5) - hash) + token.charCodeAt(i);
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Convert CVL string to token set
   */
  private cvlToTokenSet(cvl: string): Set<string> {
    const tokens = cvl.split(' ').filter(t => t.length > 0);
    const tokenSet = new Set<string>();

    // Add individual tokens
    for (const token of tokens) {
      tokenSet.add(token);
    }

    // Add bigrams
    for (let i = 0; i < tokens.length - 1; i++) {
      tokenSet.add(`${tokens[i]}_${tokens[i + 1]}`);
    }

    // Add trigrams
    for (let i = 0; i < tokens.length - 2; i++) {
      tokenSet.add(`${tokens[i]}_${tokens[i + 1]}_${tokens[i + 2]}`);
    }

    return tokenSet;
  }

  /**
   * Compute Jaccard similarity between two token sets
   */
  jaccardSimilarity(set1: Set<string>, set2: Set<string>): number {
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);

    if (union.size === 0) {
      return 0;
    }

    return intersection.size / union.size;
  }

  /**
   * Get embedding for a pattern
   */
  getEmbedding(patternId: string): Set<string> | undefined {
    return this.embeddings.get(patternId);
  }

  /**
   * Check if pattern exists in index
   */
  has(patternId: string): boolean {
    return this.embeddings.has(patternId);
  }

  /**
   * Remove pattern from index
   */
  remove(patternId: string): void {
    this.embeddings.delete(patternId);
    // Note: Buckets are not cleaned up for performance
  }

  /**
   * Clear all patterns
   */
  clear(): void {
    this.embeddings.clear();
    this.buckets.clear();
  }

  /**
   * Get index size
   */
  size(): number {
    return this.embeddings.size;
  }

  /**
   * Get index statistics
   */
  getStats() {
    return {
      size: this.embeddings.size,
      numPerm: this.numPerm,
      threshold: this.threshold,
      numBuckets: this.buckets.size
    };
  }
}
