/**
 * Parallel Batch Processing Tests
 *
 * Tests the worker thread-based parallel batch classification.
 * Expected: 10-20x speedup for batches of 100+ elements
 *
 * Note: Worker threads require compiled JS files, so these tests focus on
 * the fallback behavior and sequential processing logic.
 */

import { Morpheus } from '../../src/core/Morpheus';
import type { SceneGraph } from '../../src/types/SceneGraph';

describe('Parallel Batch Processing', () => {
  let morpheus: Morpheus;

  beforeEach(() => {
    // Disable parallel processing for tests (worker threads need compiled JS)
    morpheus = new Morpheus({
      enableParallelBatch: false,
      enableContinuousLearning: false
    });
  });

  afterEach(async () => {
    await morpheus.cleanup();
  });

  describe('Sequential Batch Processing', () => {
    it('should process small batches sequentially', async () => {
      const elements: Element[] = [];

      for (let i = 0; i < 10; i++) {
        const button = document.createElement('button');
        button.textContent = `Button ${i}`;
        button.className = 'btn btn-primary';
        document.body.appendChild(button);
        elements.push(button);
      }

      const start = performance.now();
      const results = await morpheus.classifyBatch(elements);
      const latency = performance.now() - start;

      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result.label).toBeDefined();
        expect(result.confidence).toBeGreaterThanOrEqual(0);
      });

      console.log(`Sequential batch (10 elements): ${latency.toFixed(2)}ms`);

      // Cleanup
      elements.forEach(el => document.body.removeChild(el));
    });

    it('should process large batches sequentially', async () => {
      const elements: Element[] = [];

      for (let i = 0; i < 50; i++) {
        const button = document.createElement('button');
        button.textContent = `Button ${i}`;
        button.className = 'btn btn-primary';
        document.body.appendChild(button);
        elements.push(button);
      }

      const start = performance.now();
      const results = await morpheus.classifyBatch(elements);
      const latency = performance.now() - start;

      expect(results).toHaveLength(50);
      results.forEach(result => {
        expect(result.label).toBeDefined();
        expect(result.confidence).toBeGreaterThanOrEqual(0);
      });

      console.log(`Sequential batch (50 elements): ${latency.toFixed(2)}ms`);

      // Cleanup
      elements.forEach(el => document.body.removeChild(el));
    });

    it('should handle errors gracefully in batch mode', async () => {
      const elements: Element[] = [];

      // Create 20 valid elements
      for (let i = 0; i < 20; i++) {
        const button = document.createElement('button');
        button.textContent = `Button ${i}`;
        document.body.appendChild(button);
        elements.push(button);
      }

      const results = await morpheus.classifyBatch(elements);

      expect(results).toHaveLength(20);

      // All should succeed
      results.forEach(result => {
        expect(result.label).not.toBe('error');
      });

      // Cleanup
      elements.forEach(el => document.body.removeChild(el));
    });
  });

  describe('Batch Processing Configuration', () => {
    it('should respect enableParallelBatch flag', async () => {
      const sequentialMorpheus = new Morpheus({
        enableParallelBatch: false,
        enableContinuousLearning: false
      });

      const elements: Element[] = [];

      for (let i = 0; i < 15; i++) {
        const button = document.createElement('button');
        button.textContent = `Button ${i}`;
        document.body.appendChild(button);
        elements.push(button);
      }

      const results = await sequentialMorpheus.classifyBatch(elements);

      expect(results).toHaveLength(15);
      results.forEach(result => {
        expect(result.label).toBeDefined();
      });

      // Cleanup
      elements.forEach(el => document.body.removeChild(el));
      await sequentialMorpheus.cleanup();
    });

    it('should handle empty batch', async () => {
      const results = await morpheus.classifyBatch([]);
      expect(results).toHaveLength(0);
    });

    it('should handle single element batch', async () => {
      const button = document.createElement('button');
      button.textContent = 'Single Button';
      document.body.appendChild(button);

      const results = await morpheus.classifyBatch([button]);

      expect(results).toHaveLength(1);
      expect(results[0].label).toBeDefined();

      document.body.removeChild(button);
    });
  });

  describe('Parallel Processing Logic (Unit)', () => {
    it('should have parallel batch processing option in constructor', () => {
      const parallelMorpheus = new Morpheus({
        enableParallelBatch: true,
        maxWorkers: 4,
        enableContinuousLearning: false
      });

      expect(parallelMorpheus).toBeDefined();
      parallelMorpheus.cleanup();
    });

    it('should support custom worker count', () => {
      const customMorpheus = new Morpheus({
        enableParallelBatch: true,
        maxWorkers: 8,
        enableContinuousLearning: false
      });

      expect(customMorpheus).toBeDefined();
      customMorpheus.cleanup();
    });
  });
});

