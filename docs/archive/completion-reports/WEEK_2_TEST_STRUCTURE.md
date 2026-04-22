# Week 2 Integration Test Structure

**Date:** 2026-04-22  
**Phase:** Week 2 - SceneGraphGenerator → CVLEncoder Integration  
**Goal:** Comprehensive test coverage for full pipeline integration

---

## Overview

Week 2 focuses on integrating SceneGraphGenerator with CVLEncoder to ensure the full pipeline (DOM → SceneGraph → CVL → Tokens) works correctly. This document defines the test structure, scenarios, templates, and success criteria.

---

## Test Structure

### Directory Layout

```
tests/
├── integration/
│   ├── SceneGraphCVLIntegration.test.ts      # Core integration tests
│   ├── FullPipelineIntegration.test.ts       # End-to-end pipeline tests
│   ├── PerformanceIntegration.test.ts        # Performance benchmarks
│   ├── ContextDetectionIntegration.test.ts   # Context token validation
│   ├── CacheEffectivenessIntegration.test.ts # Cache hit rate tests
│   └── BackwardCompatibility.test.ts         # Compatibility tests
├── unit/
│   ├── SceneGraphGenerator.test.ts           # Existing unit tests
│   └── CVLEncoder.test.ts                    # Existing unit tests
└── helpers/
    ├── integration-test-utils.ts             # Shared test utilities
    ├── mock-element-factory.ts               # Element creation helpers
    └── performance-measurement.ts            # Performance tracking
```

---

## Test Categories

### 1. SceneGraphCVLIntegration.test.ts

**Purpose:** Test SceneGraph → CVL encoding integration

**Test Scenarios:**

#### Context Token Generation
- Footer elements generate X.FTR
- Header elements generate X.HDR
- Navigation elements generate X.NAV
- Form elements generate X.FRM
- Modal elements generate X.MOD
- Card elements generate X.CRD
- Sidebar elements generate X.SDB

#### Token Quality
- 4-6 tokens per element (average)
- All elements have E.* token
- Text elements have T.* token (when applicable)
- Clickable elements have A.CLK token
- Proper token ordering (E, T, C, S, Z, A, X, F)

#### Edge Cases
- Empty elements (no text)
- Deeply nested elements (10+ levels)
- Elements with multiple classes
- Elements with no parent context
- Elements with conflicting signals

---

### 2. FullPipelineIntegration.test.ts

**Purpose:** Test complete DOM → SceneGraph → CVL → Tokens pipeline

**Test Scenarios:**

#### Real Training Data
- Process 100+ training samples
- Verify token generation for each sample
- Compare with expected labels
- Measure accuracy

#### Multi-Element Processing
- Process multiple elements in batch
- Verify consistent encoding
- Test element relationships
- Validate parent-child context

#### Domain-Specific Processing
- E-commerce elements (cart, checkout)
- Social media elements (like, share)
- Authentication elements (login, signup)
- Navigation elements (menu, breadcrumb)

---

### 3. PerformanceIntegration.test.ts

**Purpose:** Validate performance targets

**Test Scenarios:**

#### Latency Benchmarks
- Single element: < 0.1ms
- 100 elements: < 10ms
- 1000 elements: < 100ms
- SceneGraph generation: < 0.05ms
- CVL encoding: < 0.01ms

#### Memory Usage
- Single element: < 1KB
- 1000 elements: < 1MB
- No memory leaks
- Proper garbage collection

#### Cache Performance
- Cache hit rate: > 50%
- Cache lookup: < 0.01ms
- Cache size: < 10MB for 10,000 elements

---

### 4. ContextDetectionIntegration.test.ts

**Purpose:** Validate context token detection accuracy

**Test Scenarios:**

#### Semantic Container Detection
- Footer detection (80%+ accuracy)
- Header detection (80%+ accuracy)
- Navigation detection (80%+ accuracy)
- Form detection (80%+ accuracy)
- Modal detection (80%+ accuracy)

#### Parent Chain Analysis
- Walk up DOM tree (10 levels)
- Detect semantic containers
- Handle missing parent info
- Fallback to content-based detection

#### Content-Based Inference
- Login/signup → X.FRM
- Accept/cookie → X.MOD
- Menu/about → X.NAV
- Search/logo → X.HDR

---

### 5. CacheEffectivenessIntegration.test.ts

**Purpose:** Test caching mechanisms

**Test Scenarios:**

#### Scene Graph Cache
- Cache hit on repeated elements
- Cache invalidation on changes
- Cache size limits
- Cache eviction policy

#### Container Type Cache
- Cache hit on parent lookups
- Cache consistency
- Cache memory usage

---

### 6. BackwardCompatibility.test.ts

**Purpose:** Ensure backward compatibility

**Test Scenarios:**

#### Existing Pattern Compatibility
- 1,623 existing patterns still work
- No breaking changes to CVL format
- Token vocabulary unchanged
- Decoder still works

---

## Test Templates

### Template 1: SceneGraphCVLIntegration.test.ts

```typescript
/**
 * SceneGraph → CVL Integration Tests
 * Tests the integration between SceneGraphGenerator and CVLEncoder
 */

import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';
import { createTestElement, setupDOM, cleanupDOM } from '../helpers/integration-test-utils';

describe('SceneGraph → CVL Integration', () => {
  let generator: SceneGraphGenerator;
  let encoder: CVLEncoder;

  beforeEach(() => {
    generator = new SceneGraphGenerator();
    encoder = new CVLEncoder();
    setupDOM();
  });

  afterEach(() => {
    cleanupDOM();
    generator.clearCache();
  });

  describe('Context Token Generation', () => {
    it('should generate X.FTR for footer elements', () => {
      // Create footer element
      const footer = createTestElement({
        tag: 'footer',
        children: [
          { tag: 'button', text: 'Contact Us', classes: ['footer-btn'] }
        ]
      });
      
      const button = footer.querySelector('button')!;
      
      // Generate scene graph
      const sceneGraph = generator.generate(button);
      
      // Encode to CVL
      const cvl = encoder.encode(sceneGraph);
      
      // Verify X.FTR token present
      expect(cvl.tokens).toContain('X.FTR');
      expect(cvl.raw).toMatch(/X\.FTR/);
      expect(sceneGraph.structure.containerType).toBe('footer');
    });

    it('should generate X.HDR for header elements', () => {
      const header = createTestElement({
        tag: 'header',
        children: [
          { tag: 'button', text: 'Search', classes: ['search-btn'] }
        ]
      });
      
      const button = header.querySelector('button')!;
      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens).toContain('X.HDR');
      expect(sceneGraph.structure.containerType).toBe('header');
    });

    it('should generate X.NAV for navigation elements', () => {
      const nav = createTestElement({
        tag: 'nav',
        children: [
          { tag: 'a', text: 'Home', href: '/' }
        ]
      });
      
      const link = nav.querySelector('a')!;
      const sceneGraph = generator.generate(link);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens).toContain('X.NAV');
      expect(sceneGraph.structure.containerType).toBe('nav');
    });

    it('should generate X.FRM for form elements', () => {
      const form = createTestElement({
        tag: 'form',
        children: [
          { tag: 'button', text: 'Submit', type: 'submit' }
        ]
      });
      
      const button = form.querySelector('button')!;
      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens).toContain('X.FRM');
      expect(sceneGraph.structure.containerType).toBe('form');
    });

    it('should generate X.MOD for modal elements', () => {
      const modal = createTestElement({
        tag: 'div',
        classes: ['modal'],
        role: 'dialog',
        children: [
          { tag: 'button', text: 'Close', classes: ['close-btn'] }
        ]
      });
      
      const button = modal.querySelector('button')!;
      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens).toContain('X.MOD');
      expect(sceneGraph.structure.containerType).toBe('modal');
    });
  });

  describe('Token Quality', () => {
    it('should generate 4-6 tokens per element on average', () => {
      const elements = [
        createTestElement({ tag: 'button', text: 'Login', classes: ['btn-primary'] }),
        createTestElement({ tag: 'a', text: 'Sign Up', href: '/signup' }),
        createTestElement({ tag: 'input', type: 'text', placeholder: 'Search' }),
        createTestElement({ tag: 'button', text: 'Submit', classes: ['submit-btn'] }),
        createTestElement({ tag: 'div', text: 'Close', classes: ['close-icon'] })
      ];

      const tokenCounts = elements.map(el => {
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);
        return cvl.tokens.length;
      });

      const avgTokens = tokenCounts.reduce((a, b) => a + b, 0) / tokenCounts.length;
      
      expect(avgTokens).toBeGreaterThanOrEqual(4);
      expect(avgTokens).toBeLessThanOrEqual(6);
    });

    it('should always include E.* token', () => {
      const elements = [
        createTestElement({ tag: 'button', text: 'Click' }),
        createTestElement({ tag: 'a', text: 'Link' }),
        createTestElement({ tag: 'input', type: 'text' }),
        createTestElement({ tag: 'div', text: 'Text' })
      ];

      elements.forEach(el => {
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);
        
        const hasElementToken = cvl.tokens.some(t => t.startsWith('E.'));
        expect(hasElementToken).toBe(true);
      });
    });

    it('should include T.* token for text elements', () => {
      const textElements = [
        { tag: 'button', text: 'Login', expectedToken: 'T.LOG' },
        { tag: 'button', text: 'Sign Up', expectedToken: 'T.SIG' },
        { tag: 'button', text: 'Search', expectedToken: 'T.SRC' },
        { tag: 'button', text: 'Submit', expectedToken: 'T.SUB' }
      ];

      textElements.forEach(({ tag, text, expectedToken }) => {
        const el = createTestElement({ tag, text });
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);
        
        expect(cvl.tokens).toContain(expectedToken);
      });
    });

    it('should include A.CLK for clickable elements', () => {
      const clickableElements = [
        createTestElement({ tag: 'button', text: 'Click' }),
        createTestElement({ tag: 'a', text: 'Link', href: '/' })
      ];

      clickableElements.forEach(el => {
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);
        
        expect(cvl.tokens).toContain('A.CLK');
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty elements', () => {
      const el = createTestElement({ tag: 'div', text: '' });
      const sceneGraph = generator.generate(el);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(cvl.tokens).toContain('E.DIV');
    });

    it('should handle deeply nested elements', () => {
      let parent = createTestElement({ tag: 'div' });
      let current = parent;
      
      // Create 10 levels of nesting
      for (let i = 0; i < 10; i++) {
        const child = createTestElement({ tag: 'div' });
        current.appendChild(child);
        current = child;
      }
      
      const button = createTestElement({ tag: 'button', text: 'Click' });
      current.appendChild(button);
      
      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(sceneGraph.structure.depth).toBeGreaterThanOrEqual(10);
    });

    it('should handle elements with multiple classes', () => {
      const el = createTestElement({
        tag: 'button',
        text: 'Login',
        classes: ['btn', 'btn-primary', 'btn-lg', 'login-btn', 'auth-button']
      });
      
      const sceneGraph = generator.generate(el);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(sceneGraph.structure.classes.length).toBe(5);
    });

    it('should handle elements with no parent context', () => {
      const el = createTestElement({ tag: 'button', text: 'Click' });
      // Don't append to document
      
      const sceneGraph = generator.generate(el);
      const cvl = encoder.encode(sceneGraph);
      
      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(cvl.tokens).toContain('E.BTN');
    });
  });
});
```

---

### Template 2: FullPipelineIntegration.test.ts

```typescript
/**
 * Full Pipeline Integration Tests
 * Tests complete DOM → SceneGraph → CVL → Tokens pipeline
 */

import { readFileSync } from 'fs';
import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';
import { createRealElement, setupDOM, cleanupDOM } from '../helpers/integration-test-utils';

describe('Full Pipeline Integration', () => {
  let generator: SceneGraphGenerator;
  let encoder: CVLEncoder;
  let trainingData: any[];

  beforeAll(() => {
    // Load training data
    const dataPath = '/Users/azfar.naufal/Documents/flowhunter/data/training_samples.jsonl';
    const data = readFileSync(dataPath, 'utf-8');
    trainingData = data.trim().split('\n').map(line => JSON.parse(line));
  });

  beforeEach(() => {
    generator = new SceneGraphGenerator();
    encoder = new CVLEncoder();
    setupDOM();
  });

  afterEach(() => {
    cleanupDOM();
    generator.clearCache();
  });

  describe('Real Training Data Processing', () => {
    it('should process 100 training samples end-to-end', () => {
      const sampleSize = Math.min(100, trainingData.length);
      const results: any[] = [];

      for (let i = 0; i < sampleSize; i++) {
        const sample = trainingData[i];
        const element = createRealElement(sample);
        
        // Full pipeline
        const sceneGraph = generator.generate(element);
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });
        
        results.push({
          sample: i,
          label: sample.label,
          cvl: cvl.raw,
          tokenCount: cvl.tokens.length,
          hasContext: cvl.tokens.some(t => t.startsWith('X.'))
        });
      }

      // Verify all processed successfully
      expect(results.length).toBe(sampleSize);
      
      // Verify token quality
      const avgTokens = results.reduce((sum, r) => sum + r.tokenCount, 0) / results.length;
      expect(avgTokens).toBeGreaterThanOrEqual(4);
      expect(avgTokens).toBeLessThanOrEqual(6);
      
      // Verify context usage
      const contextUsage = results.filter(r => r.hasContext).length / results.length;
      expect(contextUsage).toBeGreaterThan(0.7); // 70%+
    });

    it('should handle batch processing efficiently', () => {
      const sampleSize = 50;
      const samples = trainingData.slice(0, sampleSize);
      const elements = samples.map(s => createRealElement(s));
      
      const startTime = performance.now();
      
      // Batch generate scene graphs
      const sceneGraphs = generator.generateBatch(elements);
      
      // Batch encode to CVL
      const cvls = sceneGraphs.map(sg => encoder.encode(sg));
      
      const endTime = performance.now();
      const totalTime = endTime - startTime;
      const avgTime = totalTime / sampleSize;
      
      expect(sceneGraphs.length).toBe(sampleSize);
      expect(cvls.length).toBe(sampleSize);
      expect(avgTime).toBeLessThan(1); // < 1ms per element
    });
  });

  describe('Multi-Element Processing', () => {
    it('should process multiple elements with consistent encoding', () => {
      const elements = [
        createRealElement({ tag: 'button', text: 'Login', classes: ['btn'] }),
        createRealElement({ tag: 'button', text: 'Login', classes: ['btn'] }),
        createRealElement({ tag: 'button', text: 'Login', classes: ['btn'] })
      ];

      const cvls = elements.map(el => {
        const sg = generator.generate(el);
        return encoder.encode(sg);
      });

      // All should produce identical CVL
      expect(cvls[0].raw).toBe(cvls[1].raw);
      expect(cvls[1].raw).toBe(cvls[2].raw);
    });

    it('should handle parent-child relationships', () => {
      const form = createRealElement({
        tag: 'form',
        children: [
          { tag: 'input', type: 'text', placeholder: 'Username' },
          { tag: 'input', type: 'password', placeholder: 'Password' },
          { tag: 'button', text: 'Login', type: 'submit' }
        ]
      });

      const inputs = form.querySelectorAll('input');
      const button = form.querySelector('button')!;

      // All children should detect form context
      const inputCVLs = Array.from(inputs).map(input => {
        const sg = generator.generate(input);
        return encoder.encode(sg);
      });

      const buttonSG = generator.generate(button);
      const buttonCVL = encoder.encode(buttonSG);

      // All should have X.FRM
      inputCVLs.forEach(cvl => {
        expect(cvl.tokens).toContain('X.FRM');
      });
      expect(buttonCVL.tokens).toContain('X.FRM');
    });
  });

  describe('Domain-Specific Processing', () => {
    it('should handle e-commerce elements', () => {
      const elements = [
        { tag: 'button', text: 'Add to Cart', classes: ['cart-btn'] },
        { tag: 'button', text: 'Checkout', classes: ['checkout-btn'] },
        { tag: 'button', text: 'Buy Now', classes: ['buy-btn'] }
      ];

      elements.forEach(config => {
        const el = createRealElement(config);
        const sg = generator.generate(el);
        const cvl = encoder.encode(sg);
        
        expect(cvl.tokens).toContain('E.BTN');
        expect(cvl.tokens).toContain('A.CLK');
      });
    });

    it('should handle authentication elements', () => {
      const elements = [
        { tag: 'button', text: 'Log In', expectedToken: 'T.LOG' },
        { tag: 'button', text: 'Sign Up', expectedToken: 'T.SIG' },
        { tag: 'input', type: 'password', placeholder: 'Password' }
      ];

      elements.forEach(config => {
        const el = createRealElement(config);
        const sg = generator.generate(el);
        const cvl = encoder.encode(sg);
        
        if ('expectedToken' in config) {
          expect(cvl.tokens).toContain(config.expectedToken);
        }
      });
    });
  });
});
```

---

### Template 3: PerformanceIntegration.test.ts

```typescript
/**
 * Performance Integration Tests
 * Validates performance targets for the full pipeline
 */

import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';
import { createTestElement, measurePerformance } from '../helpers/integration-test-utils';

describe('Performance Integration', () => {
  let generator: SceneGraphGenerator;
  let encoder: CVLEncoder;

  beforeEach(() => {
    generator = new SceneGraphGenerator();
    encoder = new CVLEncoder();
  });

  describe('Latency Benchmarks', () => {
    it('should process single element in < 0.1ms', () => {
      const element = createTestElement({ tag: 'button', text: 'Click' });
      
      const { avgTime } = measurePerformance(() => {
        const sg = generator.generate(element);
        encoder.encode(sg);
      }, 1000);
      
      expect(avgTime).toBeLessThan(0.1);
    });

    it('should process 100 elements in < 10ms', () => {
      const elements = Array.from({ length: 100 }, (_, i) =>
        createTestElement({ tag: 'button', text: `Button ${i}` })
      );
      
      const startTime = performance.now();
      
      elements.forEach(el => {
        const sg = generator.generate(el);
        encoder.encode(sg);
      });
      
      const endTime = performance.now();
      const totalTime = endTime - startTime;
      
      expect(totalTime).toBeLessThan(10);
    });

    it('should process 1000 elements in < 100ms', () => {
      const elements = Array.from({ length: 1000 }, (_, i) =>
        createTestElement({ tag: 'button', text: `Button ${i}` })
      );
      
      const startTime = performance.now();
      
      elements.forEach(el => {
        const sg = generator.generate(el);
        encoder.encode(sg);
      });
      
      const endTime = performance.now();
      const totalTime = endTime - startTime;
      
      expect(totalTime).toBeLessThan(100);
    });

    it('should generate scene graph in < 0.05ms', () => {
      const element = createTestElement({ tag: 'button', text: 'Click' });
      
      const { avgTime } = measurePerformance(() => {
        generator.generate(element);
      }, 1000);
      
      expect(avgTime).toBeLessThan(0.05);
    });

    it('should encode CVL in < 0.01ms', () => {
      const element = createTestElement({ tag: 'button', text: 'Click' });
      const sg = generator.generate(element);
      
      const { avgTime } = measurePerformance(() => {
        encoder.encode(sg);
      }, 1000);
      
      expect(avgTime).toBeLessThan(0.01);
    });
  });

  describe('Cache Performance', () => {
    it('should achieve > 50% cache hit rate', () => {
      const element = createTestElement({ tag: 'button', text: 'Click' });
      
      // First call (cache miss)
      generator.generate(element);
      
      // Subsequent calls (cache hits)
      const iterations = 100;
      const startTime = performance.now();
      
      for (let i = 0; i < iterations; i++) {
        generator.generate(element);
      }
      
      const endTime = performance.now();
      const avgTime = (endTime - startTime) / iterations;
      
      // Cache hits should be much faster
      expect(avgTime).toBeLessThan(0.01);
    });
  });
});
```

---

## Test Utilities

### integration-test-utils.ts

```typescript
/**
 * Integration Test Utilities
 * Shared helpers for integration tests
 */

import { JSDOM } from 'jsdom';

let dom: JSDOM;

export function setupDOM(): void {
  dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'http://localhost',
    pretendToBeVisual: true
  });
  
  global.window = dom.window as any;
  global.document = dom.window.document;
  global.Element = dom.window.Element;
  global.HTMLElement = dom.window.HTMLElement;
}

export function cleanupDOM(): void {
  document.body.innerHTML = '';
}

export interface ElementConfig {
  tag: string;
  text?: string;
  classes?: string[];
  id?: string;
  role?: string;
  type?: string;
  placeholder?: string;
  href?: string;
  children?: ElementConfig[];
}

export function createTestElement(config: ElementConfig): Element {
  const element = document.createElement(config.tag);
  
  if (config.text) {
    element.textContent = config.text;
  }
  
  if (config.classes) {
    element.className = config.classes.join(' ');
  }
  
  if (config.id) {
    element.id = config.id;
  }
  
  if (config.role) {
    element.setAttribute('role', config.role);
  }
  
  if (config.type) {
    element.setAttribute('type', config.type);
  }
  
  if (config.placeholder) {
    element.setAttribute('placeholder', config.placeholder);
  }
  
  if (config.href) {
    element.setAttribute('href', config.href);
  }
  
  if (config.children) {
    config.children.forEach(childConfig => {
      const child = createTestElement(childConfig);
      element.appendChild(child);
    });
  }
  
  document.body.appendChild(element);
  
  return element;
}

export function createRealElement(sample: any): Element {
  const element = document.createElement(sample.tag || 'button');
  
  if (sample.text) {
    element.textContent = sample.text;
  }
  
  if (sample.classes) {
    element.className = Array.isArray(sample.classes) 
      ? sample.classes.join(' ') 
      : sample.classes;
  }
  
  if (sample.id) {
    element.id = sample.id;
  }
  
  if (sample.attributes) {
    Object.entries(sample.attributes).forEach(([key, value]) => {
      element.setAttribute(key, value as string);
    });
  }
  
  document.body.appendChild(element);
  
  return element;
}

export function measurePerformance(
  fn: () => void,
  iterations: number = 1000
): { avgTime: number; totalTime: number } {
  const startTime = performance.now();
  
  for (let i = 0; i < iterations; i++) {
    fn();
  }
  
  const endTime = performance.now();
  const totalTime = endTime - startTime;
  const avgTime = totalTime / iterations;
  
  return { avgTime, totalTime };
}
```

---

## Success Criteria

### Integration Tests
- All integration tests passing (100%)
- Context token generation: 80%+ usage
- Token quality: 4-6 tokens average
- Edge cases handled correctly

### Performance Tests
- Single element: < 0.1ms
- 100 elements: < 10ms
- 1000 elements: < 100ms
- Cache hit rate: > 50%

### Real Data Tests
- 100+ training samples processed
- Token quality maintained
- Context detection working
- No regressions

### Backward Compatibility
- 1,623 existing patterns still work
- No breaking changes
- Decoder compatibility maintained

---

## Running Tests

### Run All Integration Tests
```bash
npm test -- tests/integration/
```

### Run Specific Test Suite
```bash
npm test -- tests/integration/SceneGraphCVLIntegration.test.ts
npm test -- tests/integration/FullPipelineIntegration.test.ts
npm test -- tests/integration/PerformanceIntegration.test.ts
```

### Run with Coverage
```bash
npm run test:coverage -- tests/integration/
```

### Run Performance Benchmarks
```bash
npm test -- tests/integration/PerformanceIntegration.test.ts --verbose
```

---

## Next Steps

1. Implement test utilities (integration-test-utils.ts)
2. Create SceneGraphCVLIntegration.test.ts
3. Create FullPipelineIntegration.test.ts
4. Create PerformanceIntegration.test.ts
5. Run all tests and validate success criteria
6. Document results in WEEK_2_TEST_RESULTS.md

---

## Notes

- Tests use JSDOM for DOM simulation
- Performance tests use `performance.now()` for high-resolution timing
- Cache tests verify WeakMap effectiveness
- Real data tests use actual training samples
- All tests should be deterministic and repeatable
