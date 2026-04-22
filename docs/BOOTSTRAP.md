# Knowledge Base Bootstrap Guide

This guide explains how to bootstrap the MORPHEUS Knowledge Base with training patterns.

## Overview

The Knowledge Base stores learned patterns with CVL indexing for fast retrieval. Bootstrap loads initial training data to create a foundation for pattern matching.

## Training Data Format

Training data should be in JSON format with the following structure:

```json
{
  "patterns": [
    {
      "label": "login_button",
      "cvl": "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM",
      "sceneGraph": { /* SceneGraph object */ },
      "domain": "example.com",
      "framework": "react",
      "confidence": 0.95,
      "metadata": {
        "url": "https://example.com/login",
        "context": "Login form on homepage"
      }
    }
  ]
}
```

### Required Fields

- `label` (string): Classification label (e.g., "login_button", "search_input")
- `sceneGraph` (SceneGraph): Full scene graph object with geometry, appearance, content, structure, behavior

### Optional Fields

- `cvl` (string): Pre-computed CVL sequence (will be generated if not provided)
- `domain` (string): Website domain (defaults to "unknown")
- `framework` (string): JavaScript framework (defaults to sceneGraph.framework.name)
- `confidence` (number): Confidence score 0-1 (defaults to 0.85)
- `metadata` (object): Additional context (url, context, etc.)

## Bootstrap Process

### 1. Prepare Training Data

Place your training data at:
```
morpheus/data/training_patterns.json
```

See `data/training_patterns.sample.json` for an example with 3 patterns.

### 2. Run Bootstrap Script

```bash
npm run bootstrap
```

This will:
1. Load training patterns from JSON
2. Generate CVL sequences (if not provided)
3. Create Pattern objects with metadata
4. Add patterns to Knowledge Base with indexing
5. Persist to `data/learned_patterns.json`
6. Display statistics

### 3. Verify Results

The script outputs:
- Total patterns imported
- Unique labels, domains, frameworks
- Top 10 labels and domains
- Framework distribution
- Knowledge Base statistics

Example output:
```
🚀 Bootstrapping MORPHEUS Knowledge Base...

📂 Loading training data from: /path/to/training_patterns.json
📊 Found 1623 training patterns

⚙️  Importing patterns...
   Imported: 1623 patterns    

💾 Persisting to storage...

✅ Bootstrap complete!

📈 Statistics:
   Total patterns: 1623
   Skipped: 0
   Errors: 0
   Unique labels: 47
   Unique domains: 58
   Frameworks: 6

🏷️  Top 10 Labels:
   login_button: 234
   submit_button: 189
   search_input: 156
   ...

🌐 Top 10 Domains:
   github.com: 145
   google.com: 132
   amazon.com: 98
   ...

⚛️  Frameworks:
   react: 892
   vue: 345
   angular: 234
   ...

📊 Knowledge Base Stats:
   Total patterns: 1623
   Average usage: 0.00
   Last updated: 2026-04-22T07:30:00.000Z

🎉 Knowledge Base is ready for use!
   Storage: /path/to/data/learned_patterns.json
```

## Using the Knowledge Base

After bootstrap, the Knowledge Base is ready for pattern matching:

```typescript
import { KnowledgeBase } from './src/learning/KnowledgeBase';

const kb = new KnowledgeBase();

// Find matches for a CVL sequence
const matches = kb.findMatches('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK');

console.log(`Found ${matches.length} matches`);
for (const match of matches) {
  console.log(`- ${match.pattern.label} (${match.similarity.toFixed(2)} similarity, ${match.matchType})`);
}
```

## Performance

The Knowledge Base uses multi-index architecture for fast lookups:

- **Exact CVL match**: O(1) via cvlIndex Map
- **Fuzzy match**: O(n) with token-based edit distance (max distance 3)
- **Domain boost**: O(1) via domainIndex Map
- **Framework boost**: O(1) via frameworkIndex Map

Target performance: < 0.2ms per lookup

## Next Steps

After bootstrap:

1. **Test Pattern Matching**: Run tests to verify patterns load correctly
2. **Performance Benchmark**: Measure lookup latency with real patterns
3. **Integrate with Morpheus Classifier**: Use KB for classification decisions
4. **Enable Continuous Learning**: Learn new patterns from Claude at runtime

## Troubleshooting

### "Training data not found"
- Ensure `data/training_patterns.json` exists
- Check file path in error message
- Use sample file as template

### "Invalid training data format"
- Verify JSON is valid
- Check structure matches expected format
- Ensure `patterns` array exists

### "Failed to parse training data"
- Check for JSON syntax errors
- Validate SceneGraph objects are complete
- Ensure all required fields are present

### Patterns skipped during import
- Check console for specific errors
- Verify label and sceneGraph are present
- Ensure SceneGraph structure is valid

## Data Sources

Training patterns can come from:

1. **FlowMind Patterns**: Export from existing FlowMind learned patterns
2. **Manual Annotation**: Create patterns from real websites
3. **Synthetic Generation**: Generate patterns programmatically
4. **Claude Learning**: Patterns learned during runtime (continuous learning)

## Storage Format

Patterns are persisted to `data/learned_patterns.json`:

```json
{
  "version": "1.0",
  "lastUpdated": 1713768600000,
  "patterns": [
    {
      "id": "bootstrap_1713768600000_abc123",
      "cvl": "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM",
      "label": "login_button",
      "confidence": 0.95,
      "sceneGraph": { /* ... */ },
      "domain": "example.com",
      "framework": "react",
      "learnedFrom": "bootstrap",
      "timestamp": 1713768600000,
      "usageCount": 0,
      "metadata": {
        "url": "https://example.com/login",
        "validated": true
      }
    }
  ]
}
```

This format is automatically loaded on KnowledgeBase initialization.
