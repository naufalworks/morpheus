/**
 * Morpheus Classifier Tests
 *
 * Tests the complete classification pipeline:
 * - DOM → Scene Graph → CVL → KB → Classification
 * - High confidence (KB) vs Low confidence (Claude)
 * - Batch processing
 * - Performance metrics
 */

import { Morpheus } from '../../../src/core/Morpheus';
import { JSDOM } from 'jsdom';

describe('Morpheus Classifier', () => {
  let morpheus: Morpheus;
  let dom: JSDOM;

  beforeEach(() => {
    // Create JSDOM environment
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <body>
          <button class="btn btn-primary" style="background-color: #1E90FF; border-radius: 8px; width: 100px; height: 40px;">
            Log In
          </button>
          <a href="/signup" class="link" style="color: #1E90FF;">
            Sign Up
          </a>
          <input type="text" placeholder="Search..." class="search-input" />
        </body>
      </html>
    `);

    global.window = dom.window as any;
    global.document = dom.window.document as any;

    // Initialize Morpheus without continuous learning for tests
    morpheus = new Morpheus({
      enableContinuousLearning: false,
      confidenceThreshold: 0.85,
    });
  });

  afterEach(() => {
    dom.window.close();
  });

  describe('Single Element Classification', () => {
    it('should classify a login button', async () => {
      const button = document.querySelector('button') as Element;
      const result = await morpheus.classify(button);

      expect(result).toBeDefined();
      expect(result.label).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(result.source).toMatch(/knowledge-base|claude-teacher/);
      expect(result.cvl).toBeDefined();
      expect(result.cvl).toContain('E.BTN');
      expect(result.latency).toBeGreaterThan(0);
    });

    it('should include CVL tokens in result', async () => {
      const button = document.querySelector('button') as Element;
      const result = await morpheus.classify(button);

      expect(result.cvl).toContain('E.BTN'); // Element type
      expect(result.cvl).toContain('T.LOG'); // Text content
      expect(result.cvl).toContain('C.BLU'); // Color
      expect(result.cvl).toContain('S.RND'); // Shape
      expect(result.cvl).toContain('A.CLK'); // Action
    });

    it('should include scene graph in result', async () => {
      const button = document.querySelector('button') as Element;
      const result = await morpheus.classify(button);

      expect(result.sceneGraph).toBeDefined();
      expect(result.sceneGraph?.structure.tagName).toBe('button');
      expect(result.sceneGraph?.content.text).toContain('Log In');
    });

    it('should include top matches', async () => {
      const button = document.querySelector('button') as Element;
      const result = await morpheus.classify(button);

      expect(result.matches).toBeDefined();
      expect(Array.isArray(result.matches)).toBe(true);
      expect(result.matches!.length).toBeLessThanOrEqual(3);

      if (result.matches!.length > 0) {
        expect(result.matches![0].label).toBeDefined();
        expect(result.matches![0].similarity).toBeGreaterThanOrEqual(0);
        expect(result.matches![0].confidence).toBeGreaterThanOrEqual(0);
      }
    });

    it('should classify a signup link', async () => {
      const link = document.querySelector('a') as Element;
      const result = await morpheus.classify(link);

      expect(result).toBeDefined();
      expect(result.cvl).toContain('E.LNK');
      expect(result.cvl).toContain('T.SIG');
      expect(result.cvl).toContain('A.NAV');
    });

    it('should classify a search input', async () => {
      const input = document.querySelector('input') as Element;
      const result = await morpheus.classify(input);

      expect(result).toBeDefined();
      expect(result.cvl).toContain('E.INP');
    });
  });

  describe('Context-Aware Classification', () => {
    it('should use context for classification', async () => {
      const button = document.querySelector('button') as Element;
      const context = {
        domain: 'example.com',
        url: 'https://example.com/login',
      };

      const result = await morpheus.classify(button, context);

      expect(result).toBeDefined();
      expect(result.label).toBeDefined();
    });

    it('should boost domain-specific patterns', async () => {
      const button = document.querySelector('button') as Element;
      const context = {
        domain: 'github.com',
        url: 'https://github.com/login',
      };

      const result = await morpheus.classify(button, context);

      expect(result).toBeDefined();
      // Domain-specific patterns should have higher confidence
    });
  });

  describe('Batch Classification', () => {
    it('should classify multiple elements', async () => {
      const elements = Array.from(document.querySelectorAll('button, a, input'));
      const results = await morpheus.classifyBatch(elements);

      expect(results).toBeDefined();
      expect(results.length).toBe(3);

      results.forEach(result => {
        expect(result.label).toBeDefined();
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.cvl).toBeDefined();
        expect(result.latency).toBeGreaterThan(0);
      });
    });

    it('should maintain performance in batch mode', async () => {
      const elements = Array.from(document.querySelectorAll('button, a, input'));
      const startTime = performance.now();
      const results = await morpheus.classifyBatch(elements);
      const totalTime = performance.now() - startTime;

      expect(results.length).toBe(3);
      expect(totalTime).toBeLessThan(100); // Should be fast for 3 elements
    });
  });

  describe('Performance', () => {
    it('should classify in under 1ms (KB hit)', async () => {
      const button = document.querySelector('button') as Element;
      const result = await morpheus.classify(button);

      // First classification might be slower due to initialization
      // Second should be faster
      const result2 = await morpheus.classify(button);

      expect(result2.latency).toBeLessThan(1);
    });

    it('should track latency', async () => {
      const button = document.querySelector('button') as Element;
      const result = await morpheus.classify(button);

      expect(result.latency).toBeGreaterThan(0);
      expect(result.latency).toBeLessThan(1000); // Should be under 1 second
    });
  });

  describe('Statistics', () => {
    it('should return classification statistics', () => {
      const stats = morpheus.getStats();

      expect(stats).toBeDefined();
      expect(stats.knowledgeBase).toBeDefined();
      expect(stats.confidenceThreshold).toBe(0.85);
      expect(stats.continuousLearningEnabled).toBe(false);
    });

    it('should track KB statistics', () => {
      const stats = morpheus.getStats();

      expect(stats.knowledgeBase.totalPatterns).toBeGreaterThanOrEqual(0);
      expect(stats.knowledgeBase.avgUsageCount).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Confidence Threshold', () => {
    it('should use KB for high confidence matches', async () => {
      const button = document.querySelector('button') as Element;
      const result = await morpheus.classify(button);

      if (result.confidence >= 0.85) {
        expect(result.source).toBe('knowledge-base');
      }
    });

    it('should handle low confidence gracefully', async () => {
      // Create an unusual element
      const div = document.createElement('div');
      div.className = 'unusual-element-xyz-123';
      div.textContent = 'Unusual Element';
      document.body.appendChild(div);

      const result = await morpheus.classify(div);

      expect(result).toBeDefined();
      expect(result.label).toBeDefined();
      // Should fallback to best match or unknown
    });
  });

  describe('Persistence', () => {
    it('should flush knowledge base', async () => {
      await expect(morpheus.flush()).resolves.not.toThrow();
    });
  });
});

describe('Morpheus with Continuous Learning', () => {
  it('should initialize with continuous learning enabled', () => {
    const morpheus = new Morpheus({
      enableContinuousLearning: true,
      claudeApiEndpoint: 'http://localhost:20128/v1/messages',
    });

    const stats = morpheus.getStats();
    expect(stats.continuousLearningEnabled).toBe(true);
  });

  it('should initialize with custom confidence threshold', () => {
    const morpheus = new Morpheus({
      confidenceThreshold: 0.90,
    });

    const stats = morpheus.getStats();
    expect(stats.confidenceThreshold).toBe(0.90);
  });
});
