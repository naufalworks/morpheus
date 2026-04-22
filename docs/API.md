# MORPHEUS API Reference

## Core Classes

### Morpheus

Main classifier interface that orchestrates the entire classification pipeline.

```typescript
class Morpheus {
  constructor(options?: MorpheusOptions)
  classify(element: Element): Promise<ClassificationResult>
  getVocabulary(): CVLVocabulary
}
```

#### Constructor Options

```typescript
interface MorpheusOptions {
  vocabularyPath?: string;        // Path to CVL vocabulary JSON
  knowledgeBasePath?: string;     // Path to learned patterns JSON
  confidenceThreshold?: number;   // Threshold for Claude calls (default: 0.85)
  enableLearning?: boolean;       // Enable continuous learning (default: true)
  maxTokens?: number;             // Max CVL tokens per element (default: 12)
}
```

#### classify()

Classifies a DOM element and returns the result.

```typescript
async classify(element: Element): Promise<ClassificationResult>
```

**Parameters:**
- `element` - DOM element to classify

**Returns:**
```typescript
interface ClassificationResult {
  label: string;           // Classification label (e.g., "login", "menu")
  confidence: number;      // Confidence score (0-1)
  source: 'kb' | 'claude'; // Source of classification
  latency: number;         // Classification time in ms
  cvl?: string;            // CVL token sequence
  reasoning?: string;      // Claude's reasoning (if source='claude')
}
```

**Example:**
```typescript
const morpheus = new Morpheus();
const button = document.querySelector('button');
const result = await morpheus.classify(button);

console.log(result.label);      // "login"
console.log(result.confidence); // 0.95
console.log(result.source);     // "kb"
console.log(result.latency);    // 0.22
```

---

### SceneGraphGenerator

Extracts structured scene graphs from DOM elements.

```typescript
class SceneGraphGenerator {
  generate(element: Element): SceneGraph
  generateBatch(elements: Element[]): SceneGraph[]
  clearCache(): void
}
```

#### generate()

Generates a scene graph from a single DOM element.

```typescript
generate(element: Element): SceneGraph
```

**Parameters:**
- `element` - DOM element to analyze

**Returns:**
```typescript
interface SceneGraph {
  geometry: Geometry;
  appearance: Appearance;
  content: Content;
  structure: Structure;
  behavior: Behavior;
  framework?: Framework;
}
```

**Example:**
```typescript
const generator = new SceneGraphGenerator();
const button = document.querySelector('button');
const sceneGraph = generator.generate(button);

console.log(sceneGraph.content.text);        // "Login"
console.log(sceneGraph.structure.tagName);   // "button"
console.log(sceneGraph.geometry.width);      // 120
```

#### generateBatch()

Generates scene graphs for multiple elements efficiently.

```typescript
generateBatch(elements: Element[]): SceneGraph[]
```

**Parameters:**
- `elements` - Array of DOM elements

**Returns:** Array of scene graphs

**Example:**
```typescript
const buttons = document.querySelectorAll('button');
const sceneGraphs = generator.generateBatch(Array.from(buttons));
```

#### clearCache()

Clears the internal WeakMap cache (useful for testing).

```typescript
clearCache(): void
```

---

### CVLEncoder

Encodes scene graphs to CVL token sequences.

```typescript
class CVLEncoder {
  constructor(options?: CVLEncoderOptions)
  encode(sceneGraph: SceneGraph, context?: Context): CVLSequence
  getVocabulary(): CVLVocabulary
}
```

#### Constructor Options

```typescript
interface CVLEncoderOptions {
  vocabularyPath?: string;  // Path to CVL vocabulary JSON
  maxTokens?: number;       // Max tokens per sequence (default: 12)
}
```

#### encode()

Encodes a scene graph to CVL tokens.

```typescript
encode(sceneGraph: SceneGraph, context?: Context): CVLSequence
```

**Parameters:**
- `sceneGraph` - Scene graph to encode
- `context` - Optional context (URL, domain)

**Returns:**
```typescript
interface CVLSequence {
  tokens: string[];           // Array of CVL tokens
  raw: string;                // Space-separated token string
  categories: CVLCategory[];  // Token categories (E, T, C, etc.)
}
```

**Example:**
```typescript
const encoder = new CVLEncoder();
const cvl = encoder.encode(sceneGraph, { domain: 'example.com' });

console.log(cvl.raw);     // "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM"
console.log(cvl.tokens);  // ["E.BTN", "T.LOG", "C.BLU", ...]
```

---

### KnowledgeBase

Stores and retrieves learned patterns.

```typescript
class KnowledgeBase {
  constructor(options?: KnowledgeBaseOptions)
  findMatches(cvl: string, context: Context, options?: MatchOptions): Match[]
  learn(pattern: Pattern): void
  persist(): void
  getStats(): KBStats
}
```

#### Constructor Options

```typescript
interface KnowledgeBaseOptions {
  storagePath?: string;     // Path to patterns JSON
  autoSave?: boolean;       // Auto-save on learn (default: true)
}
```

#### findMatches()

Finds matching patterns for a CVL sequence.

```typescript
findMatches(cvl: string, context: Context, options?: MatchOptions): Match[]
```

**Parameters:**
- `cvl` - CVL token sequence
- `context` - Context (domain, URL)
- `options` - Match options

```typescript
interface MatchOptions {
  minConfidence?: number;   // Min confidence (default: 0.7)
  maxResults?: number;      // Max results (default: 5)
  fuzzyMatch?: boolean;     // Enable fuzzy matching (default: true)
}
```

**Returns:**
```typescript
interface Match {
  pattern: Pattern;
  similarity: number;       // Similarity score (0-1)
  editDistance: number;     // Edit distance from CVL
}
```

**Example:**
```typescript
const kb = new KnowledgeBase();
const matches = kb.findMatches(
  "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM",
  { domain: 'example.com' },
  { minConfidence: 0.8, maxResults: 3 }
);

console.log(matches[0].pattern.label);  // "login"
console.log(matches[0].similarity);     // 0.95
```

#### learn()

Stores a new pattern in the knowledge base.

```typescript
learn(pattern: Pattern): void
```

**Parameters:**
```typescript
interface Pattern {
  cvl: string;              // CVL token sequence
  label: string;            // Classification label
  domain: string;           // Domain where pattern was found
  confidence: number;       // Confidence score
  framework?: string;       // Framework (react, vue, angular)
  timestamp?: number;       // When pattern was learned
}
```

**Example:**
```typescript
kb.learn({
  cvl: "E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM",
  label: "login",
  domain: "example.com",
  confidence: 0.95
});
```

#### persist()

Saves the knowledge base to disk.

```typescript
persist(): void
```

#### getStats()

Returns knowledge base statistics.

```typescript
getStats(): KBStats
```

**Returns:**
```typescript
interface KBStats {
  totalPatterns: number;
  uniqueLabels: number;
  uniqueDomains: number;
  avgConfidence: number;
  conflicts: number;
}
```

---

### ClaudeTeacher

Integrates with Claude API for continuous learning.

```typescript
class ClaudeTeacher {
  constructor(options?: ClaudeTeacherOptions)
  classify(sceneGraph: SceneGraph, cvl: string, context: Context): Promise<ClaudeResult>
}
```

#### Constructor Options

```typescript
interface ClaudeTeacherOptions {
  endpoint?: string;        // API endpoint (default: http://localhost:20128/v1/messages)
  model?: string;           // Model name (default: kr/claude-haiku-4.5)
  timeout?: number;         // Request timeout in ms (default: 10000)
}
```

#### classify()

Asks Claude to classify an element.

```typescript
async classify(
  sceneGraph: SceneGraph, 
  cvl: string, 
  context: Context
): Promise<ClaudeResult>
```

**Returns:**
```typescript
interface ClaudeResult {
  label: string;
  confidence: number;
  reasoning: string;
}
```

---

## Type Definitions

### SceneGraph

```typescript
interface SceneGraph {
  geometry: Geometry;
  appearance: Appearance;
  content: Content;
  structure: Structure;
  behavior: Behavior;
  framework?: Framework;
}

interface Geometry {
  width: number;
  height: number;
  aspectRatio: number;
  borderRadius: number;
  x: number;
  y: number;
}

interface Appearance {
  backgroundColor: string;
  color: string;
  border: string;
  boxShadow: string;
  opacity: number;
  backgroundImage?: string;
}

interface Content {
  text: string;
  textLength: number;
  fontSize: number;
  fontWeight: string;
  hasIcon: boolean;
  iconType?: string;
  placeholder?: string;
}

interface Structure {
  tagName: string;
  classes: string[];
  role?: string;
  ariaLabel?: string;
  parent: string;
  siblings: number;
  depth: number;
  id?: string;
  parentChain?: string[];
  containerType?: string;
  position?: {
    vertical?: string;
    zIndex?: number;
  };
}

interface Behavior {
  clickable: boolean;
  hoverable: boolean;
  focusable: boolean;
  eventListeners: string[];
  disabled: boolean;
}

interface Framework {
  name: string;
  component?: string;
  version?: string;
}
```

### CVL Types

```typescript
type CVLCategory = 'E' | 'T' | 'C' | 'S' | 'Z' | 'A' | 'X' | 'F';

interface CVLSequence {
  tokens: string[];
  raw: string;
  categories: CVLCategory[];
}

interface CVLVocabulary {
  version: string;
  categories: {
    [key in CVLCategory]: CategoryDefinition;
  };
  encoding_rules: EncodingRules;
}
```

### Context

```typescript
interface Context {
  url?: string;
  domain?: string;
  framework?: string;
}
```

---

## Usage Examples

### Basic Classification

```typescript
import { Morpheus } from 'morpheus';

const morpheus = new Morpheus();
const button = document.querySelector('.login-button');
const result = await morpheus.classify(button);

if (result.confidence > 0.9) {
  console.log(`High confidence: ${result.label}`);
}
```

### Custom Vocabulary

```typescript
import { Morpheus } from 'morpheus';

const morpheus = new Morpheus({
  vocabularyPath: './custom-vocabulary.json',
  confidenceThreshold: 0.9
});
```

### Batch Processing

```typescript
import { SceneGraphGenerator, CVLEncoder } from 'morpheus';

const generator = new SceneGraphGenerator();
const encoder = new CVLEncoder();

const buttons = document.querySelectorAll('button');
const sceneGraphs = generator.generateBatch(Array.from(buttons));
const cvlSequences = sceneGraphs.map(sg => encoder.encode(sg));

console.log(cvlSequences.map(cvl => cvl.raw));
```

### Manual Learning

```typescript
import { KnowledgeBase } from 'morpheus';

const kb = new KnowledgeBase();

kb.learn({
  cvl: "E.BTN T.SUB C.GRN S.RND Z.LG A.CLK X.FRM",
  label: "submit",
  domain: "myapp.com",
  confidence: 0.98
});

kb.persist();
```

---

## Error Handling

All async methods can throw errors:

```typescript
try {
  const result = await morpheus.classify(element);
} catch (error) {
  if (error instanceof ClassificationError) {
    console.error('Classification failed:', error.message);
  } else if (error instanceof NetworkError) {
    console.error('Claude API unavailable:', error.message);
  }
}
```

---

## Performance Tips

1. **Use batch processing** for multiple elements
2. **Enable caching** (enabled by default)
3. **Set appropriate confidence threshold** (0.85 recommended)
4. **Reuse instances** (don't create new Morpheus for each classification)
5. **Clear cache periodically** if memory is constrained

---

## See Also

- [Architecture](ARCHITECTURE.md) - System design
- [Development Guide](DEVELOPMENT.md) - Setup and testing
- [CVL Tokens](guides/cvl-tokens.md) - Token reference
