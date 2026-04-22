# Getting Started with MORPHEUS

## Quick Start

### Installation

```bash
npm install morpheus
```

### Basic Usage

```typescript
import { Morpheus } from 'morpheus';

// Create classifier
const morpheus = new Morpheus();

// Classify a button
const button = document.querySelector('.login-button');
const result = await morpheus.classify(button);

console.log(result.label);      // "login"
console.log(result.confidence); // 0.95
console.log(result.source);     // "kb" or "claude"
```

## How It Works

MORPHEUS classifies UI elements in 3 steps:

1. **Extract Scene Graph** - Analyze DOM element structure
2. **Encode to CVL** - Convert to compact token sequence
3. **Match Pattern** - Find similar patterns in knowledge base

If confidence is low (<0.85), it asks Claude and learns the pattern.

## Example: Login Button

```typescript
const morpheus = new Morpheus();
const button = document.querySelector('button');

// First time: Asks Claude (slow, ~2s)
const result1 = await morpheus.classify(button);
// result1.source = "claude"
// result1.latency = 2000ms

// Second time: Uses KB (fast, <1ms)
const result2 = await morpheus.classify(button);
// result2.source = "kb"
// result2.latency = 0.22ms
```

## Configuration

```typescript
const morpheus = new Morpheus({
  vocabularyPath: './custom-vocabulary.json',
  knowledgeBasePath: './my-patterns.json',
  confidenceThreshold: 0.9,  // Higher = more Claude calls
  enableLearning: true,       // Auto-learn from Claude
  maxTokens: 12              // Max CVL tokens per element
});
```

## Next Steps

- [CVL Tokens](cvl-tokens.md) - Learn about token vocabulary
- [Scene Graphs](scene-graphs.md) - Understand scene graph structure
- [API Reference](../API.md) - Full API documentation
