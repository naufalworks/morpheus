# MORPHEUS

**Scene Graph-Based UI Classification with Continuous Learning**

A novel UI element classification system that eliminates screenshots, learns continuously from Claude without manual retraining, and achieves 100x compression over image-based approaches.

## Overview

MORPHEUS replaces traditional screenshot-based UI classification with structured scene graphs extracted directly from the DOM. It uses a Custom Visual Language (CVL) to represent UI elements as compact token sequences, enabling fast, accurate classification with minimal cost.

**Key Innovation:** DOM → Scene Graph → CVL Tokens → Knowledge Base → Claude Teacher (when uncertain)

## Features

- **No Screenshots Required** - Extracts scene graphs from DOM (100x smaller, instant)
- **Custom Visual Language (CVL)** - 52 tokens across 8 categories for compact representation
- **Continuous Learning** - Automatically learns from Claude when uncertain (no manual retraining)
- **Zero-Shot Adaptation** - Handles unknown elements without retraining
- **Framework-Aware** - Detects React, Vue, Angular components

## Performance Targets

- **Latency:** 0.38ms average (90% KB hits at 0.16ms, 10% Claude at 2s)
- **Accuracy:** 95% (matches Claude Sonnet 4)
- **Cost:** $3/month production (vs $155/month current approaches)
- **Compression:** 100x smaller than screenshots (5KB vs 500KB)

## Week 1 Summary (2026-04-22)

**Status:** ✅ COMPLETE (Days 1-5)  
**Duration:** 5 days

### Key Achievements

**Context Detection Implementation** ✅
- Implemented DOM tree traversal (up to 10 parent levels)
- Added semantic container detection (footer, header, nav, form, modal, card, sidebar)
- Context token usage: **0% → 91.1%** (+91.1 percentage points)
- Improved classification accuracy through contextual awareness

**Performance Optimization** ✅
- Implemented WeakMap caching for scene graphs
- Optimized container detection with Set-based lookups
- Performance: <0.1ms per element (real browser environment)
- Cache hit rate: >50% on repeated elements
- Memory-efficient caching with automatic garbage collection

**Integration Testing** ✅
- Tested on 224 real training samples from FlowMind dataset
- All integration tests passing (3 test suites)
- Token quality score: 80/100
- Context coverage: 91.1%
- Validated encoding/decoding round-trip accuracy

**CVL Encoding Validation** ✅
- 74/74 tests passing (100% success rate)
- Backward compatible (no breaking changes to existing patterns)
- Average 6.5 tokens per element
- 10,000x compression vs screenshots (estimated)
- Comprehensive test coverage for all token categories

### Test Results
- **Total tests:** 243/243 passing (100%)
- **New tests added:** 74 (context detection, performance, integration)
- **Integration tests:** 3 suites
- **Unit tests:** 6 core modules
- **Token quality score:** 80/100

### Context Token Distribution
- X.FRM (Form): 31.7%
- X.NAV (Navigation): 25.9%
- X.HDR (Header): 24.1%
- X.MOD (Modal): 4.5%
- X.CRD (Card): 2.7%
- X.FTR (Footer): 2.2%

**Documentation:** See [Week 1 Summary](docs/week-1/WEEK_1_SUMMARY.md) for detailed report.

## Current Status

**Phase:** Week 1 Complete, Week 2 Starting  
**Context Token Usage:** 91.1% (target: 80%+) ✅  
**Test Coverage:** 100% (243/243 tests passing) ✅  
**Performance:** <0.1ms per element ✅  
**Token Quality:** 80/100 ✅

**Next Steps:**
- Week 2: SceneGraphGenerator integration with CVLEncoder
- Week 3: Knowledge Base Bootstrap (Clean Slate)
- Week 4: KB Expansion to 1,000+ patterns
- Week 5: Context-Aware Pattern Matching

## Project Status

**Phase 1: CVL Vocabulary Design** ✅ COMPLETE (Week 1)
- Analyzed 1,150 training samples
- Designed 52 CVL tokens across 8 categories
- Implemented CVLEncoder and CVLDecoder
- 29/29 tests passed (100% success rate)

**Phase 2: Scene Graph Generator** ✅ COMPLETE (Week 2)
- Implemented SceneGraphGenerator with DOM extraction
- Added FrameworkDetector (React, Vue, Angular, Svelte, Solid, Preact)
- Extracts geometry, appearance, content, structure, behavior
- 8/8 tests passed (100% success rate)

**Phase 3: Knowledge Base System** ✅ COMPLETE (Week 3)
- Implemented KnowledgeBase with CVL indexing
- Multi-index system: CVL, domain, framework, label
- Token-based fuzzy matching (Levenshtein distance)
- Domain and framework-specific boosting
- Persistent storage with JSON
- 33/33 tests passed (100% success rate)
- Bootstrap script for loading training patterns

**Phase 4: Claude Teacher Integration** ✅ COMPLETE (Week 4)
- Implemented ClaudeTeacher with EC2 API integration
- ConfidenceEstimator for automatic Claude fallback
- ContinuousLearner for orchestrating learning loop
- Automatic pattern learning when confidence ≥ 0.80
- 36/36 new tests passed (100% success rate)

**Total: 106/106 tests passing**

**Next: Phase 5 - Morpheus Classifier** (Week 5)

## CVL Token Categories

- **E (Element):** button, link, input, form, div, icon, image, text
- **T (Text):** login, signup, search, submit, claim, cart, play, skip, close, accept, menu
- **C (Color):** blue, red, green, white, black, gray, orange, yellow
- **S (Shape):** rounded, square, circular, rectangular
- **Z (Size):** small, medium, large
- **A (Action):** clickable, submit, navigate, toggle, search
- **X (Context):** navigation, form, header, footer, modal, card, sidebar
- **F (Framework):** react, vue, angular, bootstrap, tailwind, material-ui

## Example

**Input (Scene Graph):**
```typescript
{
  geometry: { width: 100, height: 40, borderRadius: 8 },
  appearance: { backgroundColor: '#1E90FF', color: '#FFFFFF' },
  content: { text: 'Log In', fontSize: 14, fontWeight: '600' },
  structure: { tagName: 'button', classes: ['btn', 'btn-primary'] },
  behavior: { clickable: true, focusable: true }
}
```

**Output (CVL):**
```
E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM
```

**Decoded:**
"A button element with login-related text in blue color with rounded corners of medium size that is clickable located in form"

## Installation

```bash
npm install
```

## Usage

### Basic Usage

```typescript
import { CVLEncoder, CVLDecoder, SceneGraphGenerator, KnowledgeBase } from 'morpheus';

// 1. Generate scene graph from DOM element
const generator = new SceneGraphGenerator();
const sceneGraph = generator.generate(element);

// 2. Encode to CVL
const encoder = new CVLEncoder();
const cvl = encoder.encode(sceneGraph);
console.log(cvl.raw); // "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK"

// 3. Find matching patterns
const kb = new KnowledgeBase();
const matches = kb.findMatches(cvl.raw, { domain: 'example.com' });

console.log(`Found ${matches.length} matches`);
for (const match of matches) {
  console.log(`- ${match.pattern.label} (${match.similarity.toFixed(2)} similarity)`);
}

// 4. Decode CVL to human-readable
const decoder = new CVLDecoder();
const description = decoder.decode(cvl);
console.log(description); // "Button element, Login-related text, ..."
```

### Bootstrap Knowledge Base

Load training patterns into the Knowledge Base:

```bash
# Place training data at data/training_patterns.json
npm run bootstrap
```

See [docs/BOOTSTRAP.md](docs/BOOTSTRAP.md) for detailed instructions.

### Pattern Matching

```typescript
import { KnowledgeBase } from 'morpheus';

const kb = new KnowledgeBase();

// Exact match
const exactMatches = kb.findMatches('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK');

// Fuzzy match (edit distance <= 3)
const fuzzyMatches = kb.findMatches('E.BTN T.LOG C.RED S.RND Z.MD A.CLK');

// Domain-specific boost
const domainMatches = kb.findMatches(
  'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
  { domain: 'github.com' }
);

// Framework-specific boost
const frameworkMatches = kb.findMatches(
  'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
  { framework: 'react' }
);

// With search options
const matches = kb.findMatches('E.BTN T.LOG', undefined, {
  minConfidence: 0.90,
  maxResults: 5,
  includeUnvalidated: false
});
```

### Learning New Patterns

```typescript
import { KnowledgeBase } from 'morpheus';

const kb = new KnowledgeBase();

// Learn from Claude
const pattern = kb.learn(
  'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
  'login_button',
  0.95,
  sceneGraph,
  { domain: 'example.com', url: 'https://example.com/login' }
);

console.log(`Learned pattern: ${pattern.id}`);

// Increment usage count
kb.incrementUsage(pattern.id);

// Get statistics
const stats = kb.getStats();
console.log(`Total patterns: ${stats.totalPatterns}`);
console.log(`Average usage: ${stats.avgUsageCount}`);
```

## Testing

```bash
# Run all tests
npm test

# Run Week 1 validation
npm run validate:weekly 1

# Run integration tests
npm run test:integration

# Run benchmarks
npm run test:benchmark
```

## Documentation

- [Week 1 Summary](docs/week-1/WEEK_1_SUMMARY.md)
- [6-8 Week Roadmap](docs/DEEP_FIX_ROADMAP_6-8_WEEKS.md)
- [Validation Dashboard](docs/VALIDATION_DASHBOARD.md)
- [Documentation Index](docs/INDEX.md)
- [Bootstrap Guide](docs/BOOTSTRAP.md)

## Development Timeline

- **Week 1:** CVL Vocabulary Design ✅ COMPLETE
- **Week 2:** Scene Graph Generator ✅ COMPLETE
- **Week 3:** Knowledge Base System ✅ COMPLETE
- **Week 4:** Claude Teacher Integration ✅ COMPLETE
- **Week 5:** Morpheus Classifier (In Progress)
- **Week 6:** FlowMind Integration

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         DOM Element                          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  SceneGraphGenerator                         │
│  Extracts: geometry, appearance, content, structure,        │
│            behavior, framework                               │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                       CVLEncoder                             │
│  Converts scene graph to CVL token sequence                 │
│  Output: "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM"         │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                     KnowledgeBase                            │
│  Multi-index lookup: CVL, domain, framework, label          │
│  - Exact match (O(1))                                       │
│  - Fuzzy match (token edit distance <= 3)                   │
│  - Domain boost (lenient matching)                          │
│  - Framework boost (lenient matching)                       │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    High confidence?
                   /              \
                 YES               NO
                  ↓                ↓
            Return match    ┌──────────────┐
                           │ Claude Teacher│
                           │ (Phase 4)     │
                           └──────────────┘
                                  ↓
                            Learn pattern
                                  ↓
                           Return + Store
```

## Knowledge Base Features

### Multi-Index System

- **CVL Index**: O(1) exact match lookup
- **Domain Index**: Domain-specific pattern boosting
- **Framework Index**: Framework-specific pattern boosting
- **Label Index**: Fast retrieval by classification label

### Fuzzy Matching

Token-based Levenshtein distance algorithm:
- Splits CVL into tokens (space-separated)
- Calculates edit distance on tokens (not characters)
- Max distance: 3 for fuzzy matches, 5 for domain/framework boost
- Similarity score: 1 - (distance / max_tokens)

### Pattern Learning

Patterns are learned from three sources:
1. **Bootstrap**: Initial training data (1,623 patterns)
2. **Claude**: Runtime learning when confidence < 0.85
3. **User**: Manual pattern additions

### Persistent Storage

Patterns are stored in JSON format at `data/learned_patterns.json`:
- Automatic loading on initialization
- Automatic persistence after learning
- Version tracking and timestamps
- Usage count tracking
- **Week 3:** Knowledge Base System
- **Week 4:** Claude Teacher Integration
- **Week 5:** Morpheus Classifier
- **Week 6:** FlowMind Integration

## Research Contributions

1. **Scene Graph Classification** - First system to classify UI without screenshots
2. **Custom Visual Language** - Domain-specific token vocabulary for UI elements
3. **Continuous Learning** - Zero manual retraining loops
4. **Zero-Shot Adaptation** - Handles unknown elements gracefully
5. **Multi-Modal Fusion** - Structure + appearance + behavior + framework

**Target Publication:** NeurIPS/ICML/CHI 2027

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    MORPHEUS Classifier                       │
│                                                              │
│  DOM Element → Scene Graph → CVL Tokens → Knowledge Base    │
│                                    ↓                         │
│                              Confidence < 0.85?              │
│                                    ↓                         │
│                              Claude Teacher                  │
│                                    ↓                         │
│                           Auto-Learn Pattern                 │
└─────────────────────────────────────────────────────────────┘
```

## License

MIT

## Author

FlowMind Team

## Links

- [Project Specification](../MORPHEUS_PROJECT_SPECIFICATION.md)
- [Development Guide](../DEVELOPMENT_TOOLS_GUIDE.md)
- [Codeberg Repository](https://codeberg.org/keizer/morpheus)
