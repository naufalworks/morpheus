# Tests

MORPHEUS test suite organized by type.

## Structure

```
tests/
├── unit/              # Unit tests
│   ├── core/          # Core module tests
│   └── learning/      # Learning module tests
├── integration/       # Integration tests
├── benchmarks/        # Performance benchmarks
├── helpers/           # Test utilities
├── config/            # Test configuration
└── fixtures/          # Test data
```

## Running Tests

### All Tests
```bash
npm test
```

### Unit Tests Only
```bash
npm test tests/unit
```

### Integration Tests Only
```bash
npm test tests/integration
```

### Specific Test File
```bash
npm test -- CVLEncoder.test.ts
```

### Watch Mode
```bash
npm run test:watch
```

### With Coverage
```bash
npm run test:coverage
```

## Test Categories

### Unit Tests (`unit/`)
Test individual components in isolation.

- `core/` - SceneGraphGenerator, CVLEncoder, CVLDecoder
- `learning/` - KnowledgeBase, PatternMatcher, ContinuousLearner

### Integration Tests (`integration/`)
Test multiple components working together.

- Real DOM testing
- End-to-end classification
- KB integration

### Benchmarks (`benchmarks/`)
Performance and regression tests.

- Scene graph generation speed
- CVL encoding speed
- KB lookup performance

## Writing Tests

### Unit Test Template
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
  });
});
```

### Integration Test Template
```typescript
import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';

describe('SceneGraph + CVL Integration', () => {
  it('should generate and encode', () => {
    const generator = new SceneGraphGenerator();
    const encoder = new CVLEncoder();
    
    const element = document.createElement('button');
    const sceneGraph = generator.generate(element);
    const cvl = encoder.encode(sceneGraph);
    
    expect(cvl.raw).toContain('E.BTN');
  });
});
```

## Test Utilities

Located in `helpers/`, shared utilities for tests:

- `test-utils.ts` - Mock data generators
- `test-config.ts` - Test configuration

## See Also

- [Development Guide](../docs/DEVELOPMENT.md)
- [Contributing Guidelines](../CONTRIBUTING.md)
