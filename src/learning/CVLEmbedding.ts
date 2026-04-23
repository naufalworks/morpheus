/**
 * CVL Embedding
 *
 * Converts CVL token sequences into numerical embeddings for LSH indexing.
 * Uses n-gram based approach for fast, deterministic embeddings.
 */

export interface EmbeddingOptions {
  dimensions?: number; // Embedding vector size (default: 128)
  ngramSize?: number; // N-gram size for token sequences (default: 3)
}

export class CVLEmbedding {
  private dimensions: number;
  private ngramSize: number;
  private vocabulary: Map<string, number>;
  private nextVocabId: number;

  constructor(options: EmbeddingOptions = {}) {
    this.dimensions = options.dimensions || 128;
    this.ngramSize = options.ngramSize || 3;
    this.vocabulary = new Map();
    this.nextVocabId = 0;
  }

  /**
   * Embed a CVL token sequence into a numerical vector
   */
  embed(cvl: string): number[] {
    const tokens = cvl.split(' ').filter(t => t.length > 0);
    const embedding = new Array(this.dimensions).fill(0);

    if (tokens.length === 0) {
      return embedding;
    }

    // Extract n-grams from token sequence
    const ngrams = this.extractNgrams(tokens);

    // Hash each n-gram to embedding dimensions
    for (const ngram of ngrams) {
      const hash = this.hashNgram(ngram);
      const index = hash % this.dimensions;
      embedding[index]++;
    }

    // Normalize to unit vector
    return this.normalize(embedding);
  }

  /**
   * Extract n-grams from token sequence
   */
  private extractNgrams(tokens: string[]): string[] {
    const ngrams: string[] = [];

    // Unigrams (individual tokens)
    for (const token of tokens) {
      ngrams.push(token);
    }

    // Bigrams and trigrams
    for (let i = 0; i < tokens.length - 1; i++) {
      // Bigram
      ngrams.push(`${tokens[i]} ${tokens[i + 1]}`);

      // Trigram
      if (i < tokens.length - 2) {
        ngrams.push(`${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]}`);
      }
    }

    return ngrams;
  }

  /**
   * Hash n-gram to integer
   */
  private hashNgram(ngram: string): number {
    // Simple hash function (FNV-1a)
    let hash = 2166136261;
    for (let i = 0; i < ngram.length; i++) {
      hash ^= ngram.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return Math.abs(hash);
  }

  /**
   * Normalize vector to unit length
   */
  private normalize(vector: number[]): number[] {
    const magnitude = Math.sqrt(
      vector.reduce((sum, val) => sum + val * val, 0)
    );

    if (magnitude === 0) {
      return vector;
    }

    return vector.map(val => val / magnitude);
  }

  /**
   * Compute cosine similarity between two embeddings
   */
  cosineSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embeddings must have same dimensions');
    }

    let dotProduct = 0;
    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
    }

    return dotProduct; // Already normalized, so dot product = cosine similarity
  }

  /**
   * Get embedding dimensions
   */
  getDimensions(): number {
    return this.dimensions;
  }
}
