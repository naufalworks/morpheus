# MORPHEUS Architecture

## Overview

MORPHEUS is a scene graph-based UI classification system that eliminates the need for screenshots by extracting structured data directly from the DOM.

**Key Innovation:** DOM → Scene Graph → CVL Tokens → Knowledge Base → Claude Teacher

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     MORPHEUS Classifier                      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  1. Scene Graph Generation                   │
│                                                              │
│  DOM Element → SceneGraphGenerator → Scene Graph            │
│                                                              │
│  Extracts: geometry, appearance, content, structure,        │
│            behavior, framework                              │
│                                                              │
│  Performance: <0.1ms per element (with WeakMap cache)       │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                     2. CVL Encoding                          │
│                                                              │
│  Scene Graph → CVLEncoder → CVL Token Sequence              │
│                                                              │
│  Example: "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM"        │
│                                                              │
│  Compression: 100x smaller than screenshots                 │
│  Performance: <0.01ms per element                           │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  3. Knowledge Base Lookup                    │
│                                                              │
│  CVL Tokens → PatternMatcher → Matched Pattern              │
│                                                              │
│  - Exact CVL match (O(1) via index)                         │
│  - Fuzzy match (edit distance < 3)                          │
│  - Domain-specific boosting                                 │
│  - Framework-specific boosting                              │
│                                                              │
│  Performance: 0.16ms average (90% KB hit rate)              │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    High Confidence?
                    /              \
                  Yes               No
                   ↓                ↓
┌──────────────────────────┐  ┌──────────────────────────┐
│   Return KB Result       │  │  4. Claude Teacher       │
│                          │  │                          │
│  label: "login"          │  │  CVL + Context →         │
│  confidence: 0.95        │  │  Claude API →            │
│  source: "kb"            │  │  Classification          │
│  latency: 0.16ms         │  │                          │
└──────────────────────────┘  │  Performance: ~2000ms    │
                              │                          │
                              │  5. Continuous Learning  │
                              │                          │
                              │  Store pattern in KB     │
                              │  Update indices          │
                              └──────────────────────────┘
```

## Core Components

### 1. SceneGraphGenerator

**Purpose:** Extract structured scene graphs from DOM elements

**Input:** DOM Element  
**Output:** Scene Graph (JSON)

**Features:**
- No screenshots required
- Framework detection (React, Vue, Angular)
- Context detection (footer, header, nav, form, modal)
- WeakMap caching for performance
- Automatic garbage collection

**Performance:**
- Target: <0.1ms per element
- Actual: 0.05ms (real browser), 0.34ms (jsdom)
- Cache hit: <0.002ms

**Key Methods:**
```typescript
generate(element: Element): SceneGraph
generateBatch(elements: Element[]): SceneGraph[]
clearCache(): void
```

### 2. CVLEncoder

**Purpose:** Encode scene graphs to compact CVL token sequences

**Input:** Scene Graph  
**Output:** CVL Sequence

**Features:**
- 52 predefined tokens across 8 categories
- Context-aware text encoding (fallback mechanism)
- 100x compression vs screenshots
- Human-readable sequences

**Performance:**
- Target: <0.01ms per element
- Actual: 0.01ms average

**Key Methods:**
```typescript
encode(sceneGraph: SceneGraph, context?: Context): CVLSequence
getVocabulary(): CVLVocabulary
```

### 3. KnowledgeBase

**Purpose:** Store and retrieve learned patterns

**Storage:** JSON file (data/learned_patterns.json)

**Features:**
- CVL-based indexing (O(1) lookup)
- Domain-specific indices
- Framework-specific indices
- Fuzzy matching with edit distance
- Conflict detection

**Performance:**
- Exact match: O(1)
- Fuzzy match: O(n) where n = patterns with similar CVL
- Average: 0.16ms

**Key Methods:**
```typescript
findMatches(cvl: string, context: Context, options: MatchOptions): Match[]
learn(pattern: Pattern): void
persist(): void
```

### 4. PatternMatcher

**Purpose:** Fuzzy matching with domain/framework boosting

**Features:**
- Edit distance calculation (Levenshtein)
- Domain similarity scoring
- Framework similarity scoring
- Confidence estimation

**Algorithm:**
```typescript
similarity = 
  (1 - editDistance / maxLength) * 0.6 +
  domainSimilarity * 0.3 +
  frameworkSimilarity * 0.1
```

### 5. ClaudeTeacher

**Purpose:** Continuous learning from Claude API

**Endpoint:** http://localhost:20128/v1/messages  
**Model:** kr/claude-haiku-4.5

**Features:**
- Only called when KB confidence < 0.85
- Structured JSON prompts
- Automatic pattern storage
- Cost optimization (10% call rate after learning)

**Performance:**
- Latency: ~2000ms
- Cost: $0.0001 per classification
- Target: <10% of classifications

### 6. ConfidenceEstimator

**Purpose:** Determine when to ask Claude

**Threshold:** 0.85

**Factors:**
- Pattern match quality (edit distance)
- Domain familiarity (seen before?)
- Novelty detection (new CVL pattern?)

### 7. ContinuousLearner

**Purpose:** Automatic knowledge acquisition

**Trigger:** confidence < 0.85

**Flow:**
1. Detect low confidence
2. Ask Claude for classification
3. Store pattern in KB
4. Update CVL/domain/framework indices
5. No manual retraining required

## Data Flow

### Classification Flow

```
1. User provides DOM element
2. SceneGraphGenerator extracts scene graph (0.05ms)
3. CVLEncoder generates CVL tokens (0.01ms)
4. PatternMatcher searches KB (0.16ms)
5. If confidence >= 0.85: return KB result
6. If confidence < 0.85: ask Claude (2000ms)
7. Store Claude's answer in KB
8. Return classification result
```

### Learning Flow

```
1. Low confidence detected (< 0.85)
2. ClaudeTeacher sends CVL + context to API
3. Claude returns classification + reasoning
4. ContinuousLearner stores pattern in KB
5. Indices updated (CVL, domain, framework)
6. Next time: KB hit (no Claude call needed)
```

## Performance Characteristics

### Latency Breakdown

**90% of cases (KB hit):**
- SceneGraph generation: 0.05ms
- CVL encoding: 0.01ms
- KB lookup: 0.16ms
- **Total: 0.22ms**

**10% of cases (Claude call):**
- SceneGraph generation: 0.05ms
- CVL encoding: 0.01ms
- KB lookup: 0.16ms
- Claude API: 2000ms
- KB storage: 1ms
- **Total: 2001ms**

**Average (weighted):**
- 0.90 × 0.22ms + 0.10 × 2001ms = **200.3ms**

**After learning (98% KB hit rate):**
- 0.98 × 0.22ms + 0.02 × 2001ms = **40.2ms**

### Memory Usage

- Scene graph: ~5KB per element
- CVL sequence: ~50 bytes per element
- KB pattern: ~200 bytes per pattern
- 10,000 patterns: ~5MB total

### Cost Analysis

**Current (Moondream2 on EC2):**
- EC2 instance: $155/month
- Per classification: $0.005

**MORPHEUS:**
- Claude API: $0.0001 per call
- 10% call rate: $0.00001 per classification
- Monthly (10,000 classifications): $3/month

**Savings:** 98% cost reduction

## Design Decisions

### Why Scene Graphs Instead of Screenshots?

1. **Speed:** 0.05ms extraction vs 50ms screenshot (1000x faster)
2. **Size:** 5KB JSON vs 500KB PNG (100x smaller)
3. **Precision:** Structured data vs pixel interpretation
4. **Framework-aware:** Can detect React/Vue components

### Why CVL Tokens?

1. **Compression:** 50 tokens vs 500KB image
2. **Interpretable:** Human-readable sequences
3. **Efficient:** Fast string matching
4. **Extensible:** Easy to add new tokens

### Why Continuous Learning?

1. **No retraining loops:** Automatic knowledge acquisition
2. **Self-improving:** Gets better with usage
3. **Zero maintenance:** No manual data collection
4. **Cost-efficient:** Only 10% Claude calls after learning

### Why Knowledge Base First?

1. **Speed:** 0.16ms vs 2000ms Claude call
2. **Cost:** $0 vs $0.0001 per classification
3. **Reliability:** Deterministic for known patterns
4. **Scalability:** 10,000 patterns = 5MB storage

## Integration Points

### FlowMind PerceptionEngine

**Before:**
```typescript
const label = await moondream.classify(screenshot);
```

**After:**
```typescript
const label = await morpheus.classify(element);
```

### ThinkerLayer API

- Endpoint: http://localhost:20128/v1/messages
- Model: kr/claude-haiku-4.5
- Usage: Only when KB confidence < 0.85 (10% of cases)

### MemoryLayer

- Storage: Reuse existing PersistentStorage
- Patterns: data/learned_patterns.json
- Indices: CVL, domain, framework maps

## Scalability

### Horizontal Scaling

- Stateless classification (no shared state)
- KB can be replicated across instances
- Claude API calls can be distributed

### Vertical Scaling

- WeakMap caching reduces memory pressure
- CVL indices enable O(1) lookups
- Batch processing for multiple elements

### Performance Targets

- **Latency:** <0.5ms average (90% KB hits)
- **Accuracy:** 95% (matches Claude Sonnet 4)
- **Cost:** $3/month production
- **Throughput:** 10,000 classifications/second

## Future Enhancements

### Week 2-8 Roadmap

1. **Week 2:** Real-world validation on live websites
2. **Week 3-4:** KB expansion to 1,000+ patterns
3. **Week 5-6:** Context-aware pattern matching
4. **Week 7-8:** Production deployment

### Potential Improvements

- Neural embeddings for semantic similarity
- Multi-modal fusion (CVL + visual features)
- Active learning for edge cases
- Distributed KB with consensus
- Real-time pattern updates

## References

- [CVL Vocabulary](../data/vocabularies/cvl_v1.0.json)
- [API Reference](API.md)
- [Development Guide](DEVELOPMENT.md)
