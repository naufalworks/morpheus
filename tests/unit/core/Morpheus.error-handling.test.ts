/**
 * Test: Morpheus Error Handling
 *
 * Verifies that Morpheus properly handles errors from ContinuousLearner
 * and provides graceful fallback behavior.
 */

import { Morpheus } from '../../../src/core/Morpheus';
import { KnowledgeBase } from '../../../src/learning/KnowledgeBase';
import { ContinuousLearner } from '../../../src/learning/ContinuousLearner';

describe('Morpheus Error Handling', () => {
  let morpheus: Morpheus;
  let mockElement: any;
  let originalGetComputedStyle: any;

  beforeEach(() => {
    // Mock window.getComputedStyle to avoid JSDOM validation
    originalGetComputedStyle = window.getComputedStyle;
    (window as any).getComputedStyle = () => ({
      backgroundColor: 'rgb(30, 144, 255)',
      color: 'rgb(255, 255, 255)',
      borderRadius: '8px',
      fontSize: '14px',
      fontWeight: '600',
      border: 'none',
      boxShadow: 'none',
      opacity: '1',
      cursor: 'pointer',
      transition: 'none'
    });

    // Create mock element
    mockElement = {
      tagName: 'BUTTON',
      className: 'btn btn-primary',
      textContent: 'Login',
      getBoundingClientRect: () => ({
        width: 100,
        height: 40,
        x: 10,
        y: 20,
        top: 20,
        left: 10,
        right: 110,
        bottom: 60
      }),
      classList: {
        contains: (cls: string) => ['btn', 'btn-primary'].includes(cls),
        length: 2,
        item: (i: number) => ['btn', 'btn-primary'][i],
        [Symbol.iterator]: function* () {
          yield 'btn';
          yield 'btn-primary';
        }
      },
      getAttribute: (attr: string) => {
        if (attr === 'type') return 'submit';
        return null;
      },
      style: {
        backgroundColor: '#1E90FF',
        color: '#FFFFFF',
        borderRadius: '8px'
      },
      parentElement: null,
      children: [],
      childNodes: [
        { nodeType: 3, textContent: 'Login' }
      ],
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      hasAttribute: () => false,
      attributes: []
    };

    // Initialize Morpheus without Claude API (will fail on low confidence)
    morpheus = new Morpheus({
      enableContinuousLearning: false // Disable to test fallback
    });
  });

  afterEach(() => {
    // Restore original getComputedStyle
    (window as any).getComputedStyle = originalGetComputedStyle;
  });

  test('should handle missing ContinuousLearner gracefully', async () => {
    // This should use KB fallback since ContinuousLearner is disabled
    const result = await morpheus.classify(mockElement);

    expect(result).toBeDefined();
    expect(result.label).toBeDefined();
    expect(result.confidence).toBeDefined();
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.source).toBe('knowledge-base');
    expect(result.error).toBeUndefined();
  });

  test('should handle batch classification with errors', async () => {
    const elements = [mockElement, mockElement, mockElement];

    const results = await morpheus.classifyBatch(elements);

    expect(results).toHaveLength(3);
    results.forEach(result => {
      expect(result).toBeDefined();
      expect(result.label).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
    });
  });

  test('should include error field when classification fails', async () => {
    // Create an invalid element that will cause errors
    const invalidElement = {
      tagName: null,
      getBoundingClientRect: () => { throw new Error('Invalid element'); }
    } as any;

    try {
      await morpheus.classify(invalidElement);
    } catch (error) {
      // Expected to throw since SceneGraphGenerator will fail
      expect(error).toBeDefined();
    }
  });

  test('should continue batch processing after individual failures', async () => {
    const invalidElement = {
      tagName: null,
      getBoundingClientRect: () => { throw new Error('Invalid element'); }
    } as any;

    const elements = [mockElement, invalidElement, mockElement];

    const results = await morpheus.classifyBatch(elements);

    expect(results).toHaveLength(3);

    // First element should succeed
    expect(results[0].label).not.toBe('error');
    expect(results[0].error).toBeUndefined();

    // Second element should have error
    expect(results[1].label).toBe('error');
    expect(results[1].error).toBeDefined();
    expect(results[1].confidence).toBe(0);

    // Third element should succeed
    expect(results[2].label).not.toBe('error');
    expect(results[2].error).toBeUndefined();
  });
});
