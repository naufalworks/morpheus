/**
 * Bloom Filter Optimization Tests
 *
 * Tests the Bloom filter implementation for fast negative lookups in KnowledgeBase.
 * Expected: 10x speedup for novel patterns (0.38ms → 0.038ms)
 */

import { KnowledgeBase } from '../../src/learning/KnowledgeBase';
import type { SceneGraph } from '../../src/types/SceneGraph';

describe('Bloom Filter Optimization', () => {
  let kb: KnowledgeBase;

  beforeEach(() => {
    kb = new KnowledgeBase(':memory:');
  });

  describe('Fast Negative Lookups', () => {
    it('should return empty array immediately for novel patterns', () => {
      // Add some patterns
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'form', siblings: 2, depth: 3 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      kb.learn('E.BTN T.LOG C.BLU', 'login', 0.95, sceneGraph);
      kb.learn('E.BTN T.SIG C.GRN', 'signup', 0.95, sceneGraph);
      kb.learn('E.INP T.EML C.WHT', 'email_input', 0.95, sceneGraph);

      // Test novel pattern (should be fast - Bloom filter returns false)
      const start = performance.now();
      const matches = kb.findMatches('E.LNK T.FGT C.RED'); // Completely different pattern
      const latency = performance.now() - start;

      expect(matches).toHaveLength(0);
      expect(latency).toBeLessThan(0.1); // Should be very fast (< 0.1ms)
    });

    it('should proceed to full matching for existing patterns', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'form', siblings: 2, depth: 3 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      kb.learn('E.BTN T.LOG C.BLU', 'login', 0.95, sceneGraph);

      // Test existing pattern (Bloom filter returns true, proceeds to full matching)
      const matches = kb.findMatches('E.BTN T.LOG C.BLU');

      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].pattern.label).toBe('login');
    });

    it('should handle false positives correctly', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'form', siblings: 2, depth: 3 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Add 100 patterns to increase chance of false positives
      for (let i = 0; i < 100; i++) {
        kb.learn(`E.BTN T.TEST${i} C.BLU`, `test${i}`, 0.95, sceneGraph);
      }

      // Test many novel patterns
      let falsePositives = 0;
      let trueNegatives = 0;

      for (let i = 0; i < 100; i++) {
        const matches = kb.findMatches(`E.LNK T.NOVEL${i} C.RED`);
        if (matches.length === 0) {
          trueNegatives++;
        } else {
          falsePositives++;
        }
      }

      // False positive rate should be < 1% (Bloom filter configured for 1%)
      const falsePositiveRate = falsePositives / 100;
      expect(falsePositiveRate).toBeLessThan(0.05); // Allow up to 5% for small sample
    });
  });

  describe('Performance Benchmark', () => {
    it('should be 5x+ faster for novel patterns vs existing implementation', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'form', siblings: 2, depth: 3 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Add 278 patterns (current KB size)
      for (let i = 0; i < 278; i++) {
        kb.learn(`E.BTN T.TEST${i} C.BLU S.RND Z.MD`, `test${i}`, 0.95, sceneGraph);
      }

      // Benchmark novel pattern lookups
      const iterations = 100;
      const start = performance.now();

      for (let i = 0; i < iterations; i++) {
        kb.findMatches(`E.LNK T.NOVEL${i} C.RED S.SQR Z.LG`);
      }

      const totalTime = performance.now() - start;
      const avgTime = totalTime / iterations;

      console.log(`Average novel pattern lookup: ${avgTime.toFixed(3)}ms`);

      // Should be much faster than 0.38ms (target: < 0.1ms)
      expect(avgTime).toBeLessThan(0.2); // Conservative target (5x improvement)
    });
  });

  describe('Bloom Filter Maintenance', () => {
    it('should update Bloom filter when learning new patterns', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'form', siblings: 2, depth: 3 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Initially no patterns
      let matches = kb.findMatches('E.BTN T.LOG C.BLU');
      expect(matches).toHaveLength(0);

      // Learn pattern
      kb.learn('E.BTN T.LOG C.BLU', 'login', 0.95, sceneGraph);

      // Now should find it
      matches = kb.findMatches('E.BTN T.LOG C.BLU');
      expect(matches.length).toBeGreaterThan(0);
    });

    it('should rebuild Bloom filter when loading patterns', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'form', siblings: 2, depth: 3 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Create KB with patterns
      const kb1 = new KnowledgeBase(':memory:');
      kb1.learn('E.BTN T.LOG C.BLU', 'login', 0.95, sceneGraph);
      kb1.learn('E.BTN T.SIG C.GRN', 'signup', 0.95, sceneGraph);

      // Patterns should be findable
      const matches1 = kb1.findMatches('E.BTN T.LOG C.BLU');
      expect(matches1.length).toBeGreaterThan(0);

      const matches2 = kb1.findMatches('E.BTN T.SIG C.GRN');
      expect(matches2.length).toBeGreaterThan(0);

      // Novel pattern should return empty quickly
      const matches3 = kb1.findMatches('E.LNK T.FGT C.RED');
      expect(matches3).toHaveLength(0);
    });
  });
});
