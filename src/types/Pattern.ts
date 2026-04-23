/**
 * Pattern types for Knowledge Base
 */

import type { SceneGraph } from './SceneGraph';

export interface Pattern {
  id: string;
  cvl: string;                    // CVL token sequence
  label: string;                  // Classification label
  confidence: number;             // 0-1 confidence score
  sceneGraph: SceneGraph;         // Full scene graph
  domain: string;                 // Website domain
  framework?: string;             // React, Vue, Angular, etc.
  learnedFrom: 'bootstrap' | 'claude' | 'user';
  timestamp: number;
  usageCount: number;
  confirmations?: number;         // Number of times pattern confirmed
  metadata?: {
    url?: string;
    context?: string;
    validated?: boolean;
  };
}

export interface PatternMatch {
  pattern: Pattern;
  similarity: number;             // 0-1 similarity score
  distance: number;               // Edit distance
  matchType: 'exact' | 'fuzzy' | 'domain' | 'framework';
  confidence: number;             // Overall confidence score (0-1)
}

export interface KnowledgeBaseStats {
  totalPatterns: number;
  patternsByLabel: { [label: string]: number };
  patternsByDomain: { [domain: string]: number };
  patternsByFramework: { [framework: string]: number };
  patternsBySource: { [source: string]: number };
  avgUsageCount: number;
  lastUpdated: number;
  prefixTrieSize?: number;        // NEW: Size of CVL prefix trie
  sceneGraphStorageSize?: number; // NEW: Separate SceneGraph storage size
  lshIndexSize?: number;          // NEW: LSH index size
  lshIndexStats?: {               // NEW: LSH index statistics
    size: number;
    numPerm: number;
    threshold: number;
  };
}

export interface SearchOptions {
  domain?: string;
  framework?: string;
  minConfidence?: number;
  maxResults?: number;
  includeUnvalidated?: boolean;
}
