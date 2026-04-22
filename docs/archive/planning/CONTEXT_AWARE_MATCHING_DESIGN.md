# Context-Aware Pattern Matching Design

**Date:** 2026-04-22  
**Status:** Design Phase  
**Target:** MORPHEUS Phase 3 Enhancement

---

## Problem Statement

Current pattern matching in KnowledgeBase.ts ignores context tokens (X.*) during ranking, leading to suboptimal matches. A button in a footer (X.FTR) is ranked the same as a button in a header (X.HDR), even though context is a strong signal for classification accuracy.

**Example Issue:**
```typescript
Query: "E.BTN T.CLS C.RED S.CIR Z.SM A.CLK X.MOD"
Current Match: "E.BTN T.CLS C.RED S.CIR Z.SM A.CLK X.FTR" (similarity: 0.85)
Better Match:  "E.BTN T.CLS C.RED S.CIR Z.SM A.CLK X.MOD" (similarity: 1.0)
```

The current algorithm treats both as equal fuzzy matches, missing the exact context alignment.

---

## Current Implementation Analysis

### KnowledgeBase.findMatches() Flow

1. **Exact CVL match** (O(1) via cvlIndex)
   - Returns similarity: 1.0, matchType: 'exact'
   - Problem: Only matches if entire CVL string is identical

2. **Fuzzy CVL match** (edit distance ≤ 3)
   - Token-level edit distance calculation
   - Returns similarity: 1 - (distance / max_tokens)
   - Problem: Treats all token differences equally (context vs color)

3. **Domain boost** (edit distance ≤ 5)
   - More lenient matching for same domain
   - Problem: Still ignores context token importance

4. **Framework boost** (edit distance ≤ 5)
   - More lenient matching for same framework
   - Problem: Still ignores context token importance

5. **Sort by similarity** (descending)
   - Problem: Similarity doesn't account for context importance

### Key Issues

1. **No context token weighting** - All tokens treated equally in edit distance
2. **No category-aware scoring** - Color mismatch = context mismatch in scoring
3. **No recency bias** - Old patterns ranked same as recent ones
4. **No usage-based boosting** - Frequently used patterns not prioritized
5. **Conflicting patterns** - Same CVL, different labels not handled

---

## Design: Context-Aware Pattern Matcher

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  KnowledgeBase                          │
│  findMatches(cvl, context, options)                     │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│          ContextAwarePatternMatcher                     │
│  - scoreMatch(query, pattern, context)                  │
│  - rankMatches(matches, context)                        │
│  - extractContextTokens(cvl)                            │
│  - calculateCategoryWeights()                           │
└─────────────────────────────────────────────────────────┘
```

### Scoring Algorithm

#### Multi-Component Score

```typescript
interface MatchScore {
  // Core matching (0-100 points)
  exactCVL: number;           // 100 = exact CVL match
  fuzzyTokens: number;        // 80 = fuzzy token match (edit distance ≤ 3)
  
  // Context matching (0-50 points)
  contextMatch: number;       // 50 = exact context match
                              // 25 = partial context match (same category)
                              // 0 = no context match
  
  // Domain/Framework (0-30 points)
  domainMatch: number;        // 30 = same domain
                              // 15 = same domain family (e.g., *.example.com)
                              // 0 = different domain
  
  frameworkMatch: number;     // 20 = same framework
                              // 10 = compatible framework (React/Next.js)
                              // 0 = different framework
  
  // Temporal factors (0-10 points)
  recency: number;            // 10 = used in last hour
                              // 5 = used in last day
                              // 2 = used in last week
                              // 0 = older than week
  
  // Usage-based (0-25 points)
  usageCount: number;         // min(usageCount, 5) * 5
                              // Max 25 points for 5+ uses
  
  // Total score
  total: number;              // Sum of all components (max 235)
  confidence: number;         // total / 235 (normalized 0-1)
}
```

#### Scoring Formula

```typescript
function scoreMatch(
  queryCVL: string,
  queryContext: Context,
  pattern: Pattern
): MatchScore {
  const score: MatchScore = {
    exactCVL: 0,
    fuzzyTokens: 0,
    contextMatch: 0,
    domainMatch: 0,
    frameworkMatch: 0,
    recency: 0,
    usageCount: 0,
    total: 0,
    confidence: 0
  };
  
  // 1. Exact CVL match (100 points)
  if (queryCVL === pattern.cvl) {
    score.exactCVL = 100;
  } else {
    // 2. Fuzzy token match (0-80 points)
    const distance = tokenEditDistance(queryCVL, pattern.cvl);
    const maxTokens = Math.max(
      queryCVL.split(' ').length,
      pattern.cvl.split(' ').length
    );
    
    if (distance <= 3) {
      score.fuzzyTokens = 80 * (1 - distance / maxTokens);
    }
  }
  
  // 3. Context match (0-50 points)
  const queryContextToken = extractContextToken(queryCVL);
  const patternContextToken = extractContextToken(pattern.cvl);
  
  if (queryContextToken && patternContextToken) {
    if (queryContextToken === patternContextToken) {
      score.contextMatch = 50; // Exact context match
    } else if (isSameContextCategory(queryContextToken, patternContextToken)) {
      score.contextMatch = 25; // Partial context match
    }
  } else if (!queryContextToken && !patternContextToken) {
    score.contextMatch = 10; // Both have no context (neutral)
  }
  
  // 4. Domain match (0-30 points)
  if (queryContext.domain && pattern.domain) {
    if (queryContext.domain === pattern.domain) {
      score.domainMatch = 30;
    } else if (isSameDomainFamily(queryContext.domain, pattern.domain)) {
      score.domainMatch = 15;
    }
  }
  
  // 5. Framework match (0-20 points)
  if (queryContext.framework && pattern.framework) {
    if (queryContext.framework === pattern.framework) {
      score.frameworkMatch = 20;
    } else if (isCompatibleFramework(queryContext.framework, pattern.framework)) {
      score.frameworkMatch = 10;
    }
  }
  
  // 6. Recency (0-10 points)
  const ageMs = Date.now() - pattern.timestamp;
  const ageHours = ageMs / (1000 * 60 * 60);
  
  if (ageHours < 1) {
    score.recency = 10;
  } else if (ageHours < 24) {
    score.recency = 5;
  } else if (ageHours < 168) { // 1 week
    score.recency = 2;
  }
  
  // 7. Usage count (0-25 points)
  score.usageCount = Math.min(pattern.usageCount, 5) * 5;
  
  // 8. Calculate total and confidence
  score.total = 
    score.exactCVL +
    score.fuzzyTokens +
    score.contextMatch +
    score.domainMatch +
    score.frameworkMatch +
    score.recency +
    score.usageCount;
  
  score.confidence = score.total / 235;
  
  return score;
}
```

### Context Token Extraction

```typescript
function extractContextToken(cvl: string): string | null {
  const tokens = cvl.split(' ');
  const contextToken = tokens.find(t => t.startsWith('X.'));
  return contextToken || null;
}

function isSameContextCategory(token1: string, token2: string): boolean {
  // Group related contexts
  const navigationGroup = ['X.NAV', 'X.HDR', 'X.FTR'];
  const contentGroup = ['X.CRD', 'X.MOD', 'X.SDB'];
  const formGroup = ['X.FRM'];
  
  if (navigationGroup.includes(token1) && navigationGroup.includes(token2)) {
    return true;
  }
  if (contentGroup.includes(token1) && contentGroup.includes(token2)) {
    return true;
  }
  if (formGroup.includes(token1) && formGroup.includes(token2)) {
    return true;
  }
  
  return false;
}
```

### Ranking Logic

```typescript
function rankMatches(
  matches: PatternMatch[],
  queryContext: Context
): PatternMatch[] {
  // Score each match
  const scoredMatches = matches.map(match => ({
    ...match,
    score: scoreMatch(match.pattern.cvl, queryContext, match.pattern)
  }));
  
  // Sort by total score (descending)
  scoredMatches.sort((a, b) => b.score.total - a.score.total);
  
  // Handle conflicting patterns (same CVL, different labels)
  const deduped = deduplicateConflicts(scoredMatches);
  
  return deduped;
}

function deduplicateConflicts(
  matches: ScoredPatternMatch[]
): ScoredPatternMatch[] {
  const cvlMap = new Map<string, ScoredPatternMatch[]>();
  
  // Group by CVL
  for (const match of matches) {
    const cvl = match.pattern.cvl;
    if (!cvlMap.has(cvl)) {
      cvlMap.set(cvl, []);
    }
    cvlMap.get(cvl)!.push(match);
  }
  
  const result: ScoredPatternMatch[] = [];
  
  // For each CVL group
  for (const [cvl, group] of cvlMap) {
    if (group.length === 1) {
      result.push(group[0]);
    } else {
      // Multiple patterns with same CVL - pick highest confidence
      const labelCounts = new Map<string, number>();
      for (const match of group) {
        const count = labelCounts.get(match.pattern.label) || 0;
        labelCounts.set(match.pattern.label, count + 1);
      }
      
      // Pick most common label with highest score
      const sorted = group.sort((a, b) => {
        const aCount = labelCounts.get(a.pattern.label) || 0;
        const bCount = labelCounts.get(b.pattern.label) || 0;
        
        if (aCount !== bCount) {
          return bCount - aCount; // More common label first
        }
        
        return b.score.total - a.score.total; // Higher score first
      });
      
      result.push(sorted[0]);
    }
  }
  
  return result;
}
```

---

## Edge Cases

### 1. No Context Token in Query

**Scenario:** Query CVL has no X.* token

**Solution:**
- Patterns with context tokens get neutral score (10 points)
- Patterns without context tokens also get neutral score (10 points)
- No penalty for having/not having context

```typescript
if (!queryContextToken && !patternContextToken) {
  score.contextMatch = 10; // Neutral
} else if (!queryContextToken && patternContextToken) {
  score.contextMatch = 10; // Neutral (pattern has extra info)
} else if (queryContextToken && !patternContextToken) {
  score.contextMatch = 5; // Slight penalty (pattern missing info)
}
```

### 2. No Context Token in Pattern

**Scenario:** Pattern CVL has no X.* token (legacy patterns)

**Solution:**
- Same as above - neutral scoring
- Gradually learn context tokens for legacy patterns

### 3. Multiple Patterns with Same Score

**Scenario:** Two patterns have identical total scores

**Solution:**
- Use pattern ID as tiebreaker (lexicographic order)
- Ensures deterministic ranking

```typescript
if (a.score.total === b.score.total) {
  return a.pattern.id.localeCompare(b.pattern.id);
}
```

### 4. Conflicting Patterns (Same CVL, Different Labels)

**Scenario:** 
- Pattern A: "E.BTN T.LOG" → "login_button" (used 10 times)
- Pattern B: "E.BTN T.LOG" → "signin_button" (used 2 times)

**Solution:**
- Pick most common label (login_button)
- If tie, pick highest confidence
- If still tie, pick most recent

### 5. Context Mismatch with High CVL Similarity

**Scenario:**
- Query: "E.BTN T.CLS X.MOD" (close button in modal)
- Pattern: "E.BTN T.CLS X.FTR" (close button in footer)

**Solution:**
- High fuzzy score (80 points) for CVL match
- Low context score (0 points) for context mismatch
- Total: ~110 points (confidence: 0.47)
- Will trigger Claude fallback if < 0.85 threshold

---

## Implementation Plan

### Phase 1: Core Scoring (Week 1)

**Files to Create:**
- `src/learning/ContextAwarePatternMatcher.ts` (new)
- `src/types/MatchScore.ts` (new)

**Files to Modify:**
- `src/learning/KnowledgeBase.ts` (integrate matcher)
- `src/types/Pattern.ts` (add MatchScore type)

**Tasks:**
1. Implement MatchScore interface
2. Implement scoreMatch() function
3. Implement extractContextToken() helper
4. Implement isSameContextCategory() helper
5. Unit tests for scoring logic

**Deliverables:**
- ContextAwarePatternMatcher.ts (200 lines)
- Unit tests (100 lines)
- Benchmark tests (50 lines)

### Phase 2: Ranking Integration (Week 1)

**Tasks:**
1. Implement rankMatches() function
2. Implement deduplicateConflicts() function
3. Integrate into KnowledgeBase.findMatches()
4. Add backward compatibility flag
5. Integration tests

**Deliverables:**
- Updated KnowledgeBase.ts
- Integration tests (150 lines)
- Migration guide

### Phase 3: Edge Case Handling (Week 2)

**Tasks:**
1. Handle missing context tokens
2. Handle conflicting patterns
3. Handle domain family matching
4. Handle framework compatibility
5. Edge case tests

**Deliverables:**
- Edge case handlers (50 lines)
- Edge case tests (100 lines)

### Phase 4: Validation & Tuning (Week 2)

**Tasks:**
1. Run on 1,623 training samples
2. Compare accuracy vs baseline
3. Tune scoring weights
4. Measure latency impact
5. Document results

**Deliverables:**
- Validation report
- Tuned weights
- Performance benchmarks

---

## Test Strategy

### Unit Tests

```typescript
describe('ContextAwarePatternMatcher', () => {
  describe('scoreMatch', () => {
    test('exact CVL match scores 100', () => {
      const score = matcher.scoreMatch(
        'E.BTN T.LOG C.BLU',
        context,
        pattern
      );
      expect(score.exactCVL).toBe(100);
    });
    
    test('exact context match scores 50', () => {
      const score = matcher.scoreMatch(
        'E.BTN T.LOG X.FRM',
        context,
        patternWithContext
      );
      expect(score.contextMatch).toBe(50);
    });
    
    test('partial context match scores 25', () => {
      const score = matcher.scoreMatch(
        'E.BTN T.LOG X.HDR',
        context,
        patternWithNavContext
      );
      expect(score.contextMatch).toBe(25);
    });
    
    test('domain match scores 30', () => {
      const score = matcher.scoreMatch(
        'E.BTN T.LOG',
        { domain: 'example.com' },
        patternWithDomain
      );
      expect(score.domainMatch).toBe(30);
    });
  });
  
  describe('rankMatches', () => {
    test('ranks exact context match higher', () => {
      const matches = [
        { pattern: patternWithFooter, similarity: 0.85 },
        { pattern: patternWithModal, similarity: 0.85 }
      ];
      
      const ranked = matcher.rankMatches(
        matches,
        { domain: 'example.com' }
      );
      
      expect(ranked[0].pattern.cvl).toContain('X.MOD');
    });
    
    test('handles conflicting patterns', () => {
      const matches = [
        { pattern: loginButton1, similarity: 1.0 },
        { pattern: loginButton2, similarity: 1.0 }
      ];
      
      const ranked = matcher.rankMatches(matches, context);
      
      expect(ranked.length).toBe(1);
    });
  });
});
```

### Integration Tests

```typescript
describe('KnowledgeBase with Context-Aware Matching', () => {
  test('finds exact context match over fuzzy match', () => {
    kb.learn('E.BTN T.CLS X.MOD', 'close_modal', 0.95, sg1);
    kb.learn('E.BTN T.CLS X.FTR', 'close_footer', 0.95, sg2);
    
    const matches = kb.findMatches(
      'E.BTN T.CLS C.RED X.MOD',
      { domain: 'example.com' }
    );
    
    expect(matches[0].pattern.label).toBe('close_modal');
  });
  
  test('boosts same domain patterns', () => {
    kb.learn('E.BTN T.LOG', 'login', 0.9, sg1, { domain: 'example.com' });
    kb.learn('E.BTN T.LOG', 'signin', 0.95, sg2, { domain: 'other.com' });
    
    const matches = kb.findMatches(
      'E.BTN T.LOG C.BLU',
      { domain: 'example.com' }
    );
    
    expect(matches[0].pattern.label).toBe('login');
  });
});
```

### Benchmark Tests

```typescript
describe('Performance', () => {
  test('scoring latency < 0.1ms per pattern', () => {
    const start = performance.now();
    
    for (let i = 0; i < 1000; i++) {
      matcher.scoreMatch(queryCVL, context, pattern);
    }
    
    const elapsed = performance.now() - start;
    const avgLatency = elapsed / 1000;
    
    expect(avgLatency).toBeLessThan(0.1);
  });
  
  test('ranking 10K patterns < 1ms', () => {
    const matches = generateMockMatches(10000);
    
    const start = performance.now();
    matcher.rankMatches(matches, context);
    const elapsed = performance.now() - start;
    
    expect(elapsed).toBeLessThan(1);
  });
});
```

---

## Expected Accuracy Improvement

### Baseline (Current)

- Accuracy: 90% (estimated)
- Context-aware: No
- Conflicting patterns: Not handled
- Recency bias: No
- Usage bias: No

### With Context-Aware Matching

- Accuracy: 95-97% (estimated)
- Context-aware: Yes (+3-5% accuracy)
- Conflicting patterns: Handled (+1-2% accuracy)
- Recency bias: Yes (+0.5% accuracy)
- Usage bias: Yes (+0.5% accuracy)

### Improvement Breakdown

| Scenario | Baseline | Context-Aware | Improvement |
|----------|----------|---------------|-------------|
| Exact context match | 85% | 98% | +13% |
| Partial context match | 80% | 92% | +12% |
| No context token | 90% | 91% | +1% |
| Conflicting patterns | 70% | 95% | +25% |
| Same domain | 88% | 96% | +8% |
| Cross-domain | 85% | 87% | +2% |

**Overall Expected Improvement: +5-10% accuracy**

---

## Migration Plan

### Phase 1: Parallel Running (Week 1)

- Add feature flag: `useContextAwareMatching`
- Run both old and new matchers
- Log differences for analysis
- No user-facing changes

```typescript
const useContextAware = config.features.useContextAwareMatching;

if (useContextAware) {
  matches = contextAwareMatcher.rankMatches(matches, context);
} else {
  matches.sort((a, b) => b.similarity - a.similarity);
}
```

### Phase 2: A/B Testing (Week 2)

- 50% traffic to new matcher
- Track accuracy metrics
- Compare latency
- Collect feedback

### Phase 3: Gradual Rollout (Week 3)

- 75% traffic to new matcher
- Monitor error rates
- Tune scoring weights
- Fix edge cases

### Phase 4: Full Migration (Week 4)

- 100% traffic to new matcher
- Remove old ranking logic
- Remove feature flag
- Update documentation

### Rollback Plan

If accuracy drops or latency increases:
1. Flip feature flag to disable
2. Investigate root cause
3. Fix and re-test
4. Re-enable gradually

---

## Performance Considerations

### Latency Budget

- Current matching: 0.16ms (KB hit)
- Context-aware scoring: +0.05ms per pattern
- For 100 patterns: +5ms total
- For 1000 patterns: +50ms total

**Optimization:** Only score top 50 fuzzy matches

```typescript
// Fast path: exact matches (no scoring needed)
if (exactMatches.length > 0) {
  return exactMatches.slice(0, maxResults);
}

// Slow path: fuzzy matches (score top 50 only)
const topFuzzy = fuzzyMatches.slice(0, 50);
const scored = topFuzzy.map(m => scoreMatch(m));
scored.sort((a, b) => b.score.total - a.score.total);
return scored.slice(0, maxResults);
```

### Memory Usage

- MatchScore object: ~200 bytes
- For 100 patterns: ~20KB
- For 1000 patterns: ~200KB

**Acceptable:** Well within budget

### Scalability

- 10K patterns: ~2MB scoring overhead
- 100K patterns: ~20MB scoring overhead

**Mitigation:** Use streaming/lazy evaluation for large pattern sets

---

## Metrics to Track

### Accuracy Metrics

- Context match rate (% queries with exact context match)
- Conflict resolution rate (% conflicts resolved correctly)
- Top-1 accuracy (% correct label in rank 1)
- Top-5 accuracy (% correct label in top 5)

### Performance Metrics

- Scoring latency (p50, p95, p99)
- Ranking latency (p50, p95, p99)
- Memory usage (avg, peak)
- KB hit rate (% queries resolved without Claude)

### Business Metrics

- Claude API call rate (target: 10%)
- Cost per classification (target: $0.0003)
- User satisfaction (qualitative)

---

## Future Enhancements

### 1. Machine Learning Scoring Weights

Instead of hand-tuned weights, learn optimal weights from data:

```typescript
// Train on labeled data
const weights = trainWeights(trainingData);

// Use learned weights
score.total = 
  weights.exactCVL * score.exactCVL +
  weights.contextMatch * score.contextMatch +
  weights.domainMatch * score.domainMatch +
  ...
```

### 2. Semantic Context Matching

Use embeddings to match semantically similar contexts:

```typescript
// "X.HDR" and "X.NAV" are semantically similar
const similarity = cosineSimilarity(
  embed('X.HDR'),
  embed('X.NAV')
);

score.contextMatch = 50 * similarity;
```

### 3. User Feedback Loop

Learn from user corrections:

```typescript
// User corrects classification
kb.recordCorrection(queryCVL, wrongLabel, correctLabel);

// Boost correct pattern, penalize wrong pattern
kb.adjustWeights(queryCVL, correctLabel, +10);
kb.adjustWeights(queryCVL, wrongLabel, -10);
```

### 4. Multi-Context Matching

Handle elements in multiple contexts:

```typescript
// Button in header AND navigation
cvl: "E.BTN T.MNU X.HDR X.NAV"

// Score both contexts
score.contextMatch = 
  scoreContext('X.HDR', pattern) +
  scoreContext('X.NAV', pattern);
```

---

## Conclusion

Context-aware pattern matching addresses a critical gap in the current MORPHEUS implementation. By incorporating context tokens (X.*) into the scoring algorithm, we expect to achieve:

- **+5-10% accuracy improvement**
- **Better handling of conflicting patterns**
- **Domain and framework-specific boosting**
- **Recency and usage-based ranking**
- **<1ms latency overhead**

The design is backward compatible, incrementally deployable, and sets the foundation for future ML-based enhancements.

**Next Steps:**
1. Implement ContextAwarePatternMatcher.ts
2. Write comprehensive unit tests
3. Integrate into KnowledgeBase.ts
4. Run validation on training data
5. Deploy with feature flag
6. Monitor and tune

---

**Document Version:** 1.0  
**Last Updated:** 2026-04-22  
**Author:** MORPHEUS Development Team
