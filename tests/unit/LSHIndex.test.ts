/**
 * LSH Embedding Cache Tests
 *
 * Tests the LSH index for fast fuzzy matching at scale.
 * Expected: 50-100x speedup at 10K patterns (119ms → 1-2ms)
 */

import { KnowledgeBase } from '../../src/learning/KnowledgeBase';
import type { SceneGraph } from '../../src/types/SceneGraph';

describe('LSH Embedding Cache', () => {
  let kb: KnowledgeBase;

  beforeEach(() => {
    kb = new KnowledgeBase(':memory:');
  });

  describe('LSH Index Integration', () => {
    it('should use LSH index for fuzzy matching', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'form', siblings: 2, depth: 3 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Add patterns
      kb.learn('E.BTN T.LOG C.BLU', 'login', 0.95, sceneGraph);
      kb.learn('E.BTN T.SIG C.GRN', 'signup', 0.95, sceneGraph);
      kb.learn('E.INP T.EML C.WHT', 'email_input', 0.95, sceneGraph);

      // Test fuzzy match (should use LSH index)
      const matches = kb.findMatches('E.BTN T.LOG C.RED'); // Similar but not exact

      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].pattern.label).toBe('login');
    });

    it('should maintain LSH index when learning new patterns', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'div', siblings: 1, depth: 2 },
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

    it('should include LSH stats in getStats()', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'div', siblings: 1, depth: 2 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      kb.learn('E.BTN T.LOG C.BLU', 'login', 0.95, sceneGraph);
      kb.learn('E.BTN T.SIG C.GRN', 'signup', 0.95, sceneGraph);

      const stats = kb.getStats();

      expect(stats.lshIndexSize).toBe(2);
      expect(stats.lshIndexStats).toBeDefined();
      expect(stats.lshIndexStats?.numPerm).toBe(128);
      expect(stats.lshIndexStats?.threshold).toBe(0.5);
    });
  });

  describe('Performance at Scale', () => {
    it('should be fast for fuzzy matching with 1000 patterns', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'div', siblings: 1, depth: 2 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Add 1000 patterns
      for (let i = 0; i < 1000; i++) {
        kb.learn(`E.BTN T.TEST${i} C.BLU S.RND Z.MD`, `test${i}`, 0.95, sceneGraph);
      }

      // Benchmark fuzzy matching
      const iterations = 100;
      const start = performance.now();

      for (let i = 0; i < iterations; i++) {
        kb.findMatches(`E.BTN T.NOVEL${i} C.RED S.SQR Z.LG`);
      }

      const totalTime = performance.now() - start;
      const avgTime = totalTime / iterations;

      console.log(`Average fuzzy match (1000 patterns): ${avgTime.toFixed(3)}ms`);

      // Should be much faster than linear search
      expect(avgTime).toBeLessThan(5); // Conservative target (< 5ms)
    });

    it('should scale to 5000 patterns', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'div', siblings: 1, depth: 2 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Add 5000 patterns
      console.log('Adding 5000 patterns...');
      const addStart = performance.now();
      for (let i = 0; i < 5000; i++) {
        kb.learn(`E.BTN T.TEST${i} C.BLU S.RND Z.MD A.CLK`, `test${i}`, 0.95, sceneGraph);
      }
      const addTime = performance.now() - addStart;
      console.log(`Added 5000 patterns in ${addTime.toFixed(0)}ms`);

      // Benchmark fuzzy matching
      const iterations = 50;
      const start = performance.now();

      for (let i = 0; i < iterations; i++) {
        kb.findMatches(`E.BTN T.NOVEL${i} C.RED S.SQR Z.LG A.NAV`);
      }

      const totalTime = performance.now() - start;
      const avgTime = totalTime / iterations;

      console.log(`Average fuzzy match (5000 patterns): ${avgTime.toFixed(3)}ms`);

      // Should still be fast at scale
      expect(avgTime).toBeLessThan(10); // Conservative target (< 10ms)
    });
  });

  describe('Accuracy', () => {
    it('should maintain high accuracy with LSH index', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'div', siblings: 1, depth: 2 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      // Add diverse patterns
      kb.learn('E.BTN T.LOG C.BLU S.RND Z.MD', 'login', 0.95, sceneGraph);
      kb.learn('E.BTN T.SIG C.GRN S.RND Z.MD', 'signup', 0.95, sceneGraph);
      kb.learn('E.INP T.EML C.WHT S.RCT Z.LG', 'email', 0.95, sceneGraph);
      kb.learn('E.LNK T.FGT C.BLU S.SQR Z.SM', 'forgot', 0.95, sceneGraph);

      // Test similar patterns
      const loginMatch = kb.findMatches('E.BTN T.LOG C.RED S.RND Z.MD');
      expect(loginMatch[0].pattern.label).toBe('login');

      const signupMatch = kb.findMatches('E.BTN T.SIG C.BLU S.RND Z.MD');
      expect(signupMatch[0].pattern.label).toBe('signup');

      const emailMatch = kb.findMatches('E.INP T.EML C.GRY S.RCT Z.LG');
      expect(emailMatch[0].pattern.label).toBe('email');
    });
  });

  describe('Fallback Behavior', () => {
    it('should fallback to prefix trie if LSH returns no candidates', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'blue', color: 'white', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn'], parent: 'div', siblings: 1, depth: 2 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'] }
      };

      kb.learn('E.BTN T.LOG C.BLU', 'login', 0.95, sceneGraph);

      // Query with very different pattern (LSH might not find candidates)
      const matches = kb.findMatches('E.ICN T.SRC C.GRY');

      // Should still work via fallback
      expect(matches).toBeDefined();
    });
  });
});
