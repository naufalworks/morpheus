# MORPHEUS Development Guide

## Getting Started

### Prerequisites

- Node.js 20+
- npm 9+
- TypeScript 5.3+

### Installation

```bash
# Clone the repository
git clone https://codeberg.org/keizer/morpheus.git
cd morpheus

# Install dependencies
npm install

# Run tests
npm test

# Build
npm run build
```

## Project Structure

```
morpheus/
├── src/
│   ├── core/              # Core classification logic
│   │   ├── Morpheus.ts
│   │   ├── SceneGraphGenerator.ts
│   │   ├── CVLEncoder.ts
│   │   └── CVLDecoder.ts
│   ├── learning/          # Learning and KB
│   │   ├── KnowledgeBase.ts
│   │   ├── PatternMatcher.ts
│   │   ├── ClaudeTeacher.ts
│   │   └── ContinuousLearner.ts
│   ├── integration/       # Integration modules
│   │   └── FlowMindPlugin.ts
│   └── types/             # TypeScript types
│       ├── SceneGraph.ts
│       ├── CVL.ts
│       └── Pattern.ts
├── tests/
│   ├── unit/              # Unit tests
│   ├── integration/       # Integration tests
│   ├── benchmarks/        # Performance tests
│   ├── helpers/           # Test utilities
│   └── fixtures/          # Test data
├── scripts/               # Utility scripts
│   ├── validation/        # Validation scripts
│   ├── bootstrap/         # Bootstrap scripts
│   └── analysis/          # Analysis scripts
├── docs/                  # Documentation
├── data/                  # Data files
│   └── vocabularies/      # CVL vocabularies
└── examples/              # Usage examples
```

## Development Workflow

### 1. Create a Feature Branch

```bash
git checkout -b feature/my-feature
```

### 2. Make Changes

Edit files in `src/`, add tests in `tests/`.

### 3. Run Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test -- CVLEncoder.test.ts

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

### 4. Check Code Quality

```bash
# Lint
npm run lint

# Format check
npm run format:check

# Fix formatting
npm run format

# Run all checks
npm run validate
```

### 5. Commit Changes

```bash
git add .
git commit -m "feat: add new feature"
```

**Commit Message Format:**
```
<type>: <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `refactor`: Code refactoring
- `test`: Tests
- `chore`: Maintenance

### 6. Push and Create PR

```bash
git push origin feature/my-feature
```

Then create a pull request on Codeberg.

## Testing

### Unit Tests

Located in `tests/unit/`, organized by module:

```
tests/unit/
├── core/
│   ├── CVLEncoder.test.ts
│   ├── SceneGraphGenerator.test.ts
│   └── Morpheus.test.ts
└── learning/
    ├── KnowledgeBase.test.ts
    └── PatternMatcher.test.ts
```

**Example:**
```typescript
import { CVLEncoder } from '../../src/core/CVLEncoder';

describe('CVLEncoder', () => {
  let encoder: CVLEncoder;

  beforeEach(() => {
    encoder = new CVLEncoder();
  });

  it('should encode button element', () => {
    const sceneGraph = createMockSceneGraph();
    const result = encoder.encode(sceneGraph);
    
    expect(result.raw).toContain('E.BTN');
    expect(result.tokens.length).toBeGreaterThan(0);
  });
});
```

### Integration Tests

Located in `tests/integration/`, test multiple components together:

```typescript
import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';

describe('SceneGraph + CVL Integration', () => {
  it('should generate and encode scene graph', () => {
    const generator = new SceneGraphGenerator();
    const encoder = new CVLEncoder();
    
    const element = document.createElement('button');
    element.textContent = 'Login';
    
    const sceneGraph = generator.generate(element);
    const cvl = encoder.encode(sceneGraph);
    
    expect(cvl.raw).toContain('E.BTN');
    expect(cvl.raw).toContain('T.LOG');
  });
});
```

### Benchmarks

Located in `tests/benchmarks/`, measure performance:

```typescript
describe('Performance Benchmarks', () => {
  it('should generate scene graph in <0.1ms', () => {
    const generator = new SceneGraphGenerator();
    const element = document.createElement('button');
    
    const start = performance.now();
    generator.generate(element);
    const end = performance.now();
    
    expect(end - start).toBeLessThan(0.1);
  });
});
```

### Test Utilities

Located in `tests/helpers/`, shared test utilities:

```typescript
// tests/helpers/test-utils.ts
export function createMockSceneGraph(): SceneGraph {
  return {
    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
    appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
    content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '600', hasIcon: false },
    structure: { tagName: 'button', classes: [], parent: 'form', siblings: 3, depth: 2 },
    behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
  };
}
```

## Scripts

### Validation Scripts

```bash
# Run weekly validation
npm run validate:weekly 1

# Validate CVL tokens
ts-node scripts/validation/validate-cvl-tokens.ts
```

### Bootstrap Scripts

```bash
# Bootstrap knowledge base
ts-node scripts/bootstrap/bootstrap-kb.ts

# Bootstrap from samples
ts-node scripts/bootstrap/bootstrap-from-samples.ts
```

### Analysis Scripts

```bash
# Analyze context failures
ts-node scripts/analysis/analyze-context-failures.ts

# Measure accuracy
ts-node scripts/analysis/measure-accuracy.ts
```

## Code Style

### TypeScript

- Use strict mode
- Prefer `interface` over `type` for objects
- Use explicit return types for public methods
- Avoid `any` (use `unknown` if needed)

**Example:**
```typescript
// Good
interface User {
  id: string;
  name: string;
}

function getUser(id: string): User | null {
  // ...
}

// Bad
type User = {
  id: string;
  name: string;
}

function getUser(id: string) {
  // ...
}
```

### Naming Conventions

- Classes: PascalCase (`SceneGraphGenerator`)
- Functions: camelCase (`generateSceneGraph`)
- Constants: UPPER_SNAKE_CASE (`MAX_TOKENS`)
- Private methods: prefix with `_` (`_extractGeometry`)

### Comments

- Use JSDoc for public APIs
- Avoid obvious comments
- Explain WHY, not WHAT

**Example:**
```typescript
/**
 * Encodes a scene graph to CVL token sequence.
 * 
 * @param sceneGraph - Scene graph to encode
 * @param context - Optional context (domain, URL)
 * @returns CVL token sequence
 */
encode(sceneGraph: SceneGraph, context?: Context): CVLSequence {
  // Use containerType as fallback when keyword matching fails
  // This fixes menu misclassification (40% of errors in Week 1)
  const containerType = sceneGraph.structure.containerType;
  // ...
}
```

### File Organization

- One class per file
- File name matches class name
- Group related files in directories
- Keep files under 500 lines

## Debugging

### VS Code Launch Configuration

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Jest Current File",
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["${fileBasename}", "--runInBand"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

### Debug Tests

```bash
# Run single test with debugging
node --inspect-brk node_modules/.bin/jest tests/unit/CVLEncoder.test.ts
```

### Debug Scripts

```bash
# Run script with debugging
node --inspect-brk -r ts-node/register scripts/validation/weekly-validation.ts
```

## Performance Optimization

### Profiling

```typescript
// Add performance marks
performance.mark('start-generation');
const sceneGraph = generator.generate(element);
performance.mark('end-generation');

performance.measure('generation', 'start-generation', 'end-generation');
const measure = performance.getEntriesByName('generation')[0];
console.log(`Generation took ${measure.duration}ms`);
```

### Memory Profiling

```bash
# Run with memory profiling
node --expose-gc --inspect node_modules/.bin/jest
```

### Benchmarking

```bash
# Run benchmarks
npm run bench:all

# Run specific benchmark
npm run bench:week2
```

## Continuous Integration

### GitHub Actions

Located in `.github/workflows/ci.yml`:

```yaml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm ci
      - run: npm test
      - run: npm run lint
      - run: npm run build
```

## Release Process

### Version Bump

```bash
# Patch release (0.1.0 → 0.1.1)
npm version patch

# Minor release (0.1.0 → 0.2.0)
npm version minor

# Major release (0.1.0 → 1.0.0)
npm version major
```

### Publish

```bash
# Build
npm run build

# Publish to npm
npm publish
```

### Changelog

Update `CHANGELOG.md` with changes:

```markdown
## [0.2.0] - 2026-04-22

### Added
- Context-aware text encoding
- T.NAV, T.HDR, T.FTR tokens

### Fixed
- Menu misclassification issue

### Changed
- Improved containerType detection
```

## Troubleshooting

### Tests Failing

```bash
# Clear cache
npm run test -- --clearCache

# Update snapshots
npm run test -- -u

# Run in band (no parallel)
npm run test -- --runInBand
```

### Build Errors

```bash
# Clean build
rm -rf dist/
npm run build
```

### Type Errors

```bash
# Check types
npx tsc --noEmit
```

## Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Library](https://testing-library.com/docs/)

## Getting Help

- **Issues:** [Codeberg Issues](https://codeberg.org/keizer/morpheus/issues)
- **Discussions:** [Codeberg Discussions](https://codeberg.org/keizer/morpheus/discussions)

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) for detailed guidelines.
