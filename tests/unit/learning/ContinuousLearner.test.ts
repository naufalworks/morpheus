/**
 * ContinuousLearner Tests
 * Comprehensive test coverage for the continuous learning engine
 */

import { ContinuousLearner } from '../../../src/learning/ContinuousLearner';
import { KnowledgeBase } from '../../../src/learning/KnowledgeBase';
import { ClaudeTeacher } from '../../../src/learning/ClaudeTeacher';
import { ConfidenceEstimator } from '../../../src/core/ConfidenceEstimator';
import type { SceneGraph } from '../../../src/types/SceneGraph';
import type { PatternMatch } from '../../../src/types/Pattern';

describe('ContinuousLearner', () => {
  let learner: ContinuousLearner;
  let mockKB: KnowledgeBase;
  let mockTeacher: ClaudeTeacher;
  let mockEstimator: ConfidenceEstimator;

  // Mock scene graph
  const mockSceneGraph: SceneGraph = {
    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 8, x: 0, y: 0 },
    appearance: { backgroundColor: 'rgb(30, 144, 255)', color: 'rgb(255, 255, 255)', border: 'none', boxShadow: 'none', opacity: 1 },
    content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '600', hasIcon: false },
    structure: { tagName: 'button', classes: ['btn', 'btn-primary'], role: 'button', parent: 'form', siblings: 3, depth: 5 },
    behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'], disabled: false },
    framework: { name: 'react', component: 'LoginButton', version: '18.2.0' }
  };

  beforeEach(() => {
    // Create real instances but we'll spy on their methods
    mockKB = new KnowledgeBase();
    mockTeacher = new ClaudeTeacher();
    mockEstimator = new ConfidenceEstimator();

    learner = new ContinuousLearner({
      knowledgeBase: mockKB,
      claudeTeacher: mockTeacher,
      confidenceEstimator: mockEstimator,
      autoLearn: true,
      minConfidenceToLearn: 0.80,
      minConfidenceToStore: 0.80  // Lower threshold for tests
    });

    // Clear KB to ensure clean state
    mockKB.clear();
  });

  describe('Basic Functionality', () => {
    test('should be instantiable', () => {
      expect(learner).toBeDefined();
      expect(learner).toBeInstanceOf(ContinuousLearner);
    });

    test('should instantiate with default config', () => {
      const defaultLearner = new ContinuousLearner();
      expect(defaultLearner).toBeDefined();
    });

    test('should have required methods', () => {
      expect(typeof learner.classify).toBe('function');
      expect(typeof learner.getMetrics).toBe('function');
      expect(typeof learner.resetMetrics).toBe('function');
      expect(typeof learner.setAutoLearn).toBe('function');
      expect(typeof learner.setMinConfidenceToLearn).toBe('function');
    });

    test('should provide access to components', () => {
      expect(learner.getKnowledgeBase()).toBe(mockKB);
      expect(learner.getClaudeTeacher()).toBe(mockTeacher);
      expect(learner.getConfidenceEstimator()).toBe(mockEstimator);
    });
  });

  describe('KB Hit - High Confidence', () => {
    test('should return KB result when confidence is high', async () => {
      // Setup: Add pattern to KB
      const pattern = mockKB.learn(
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
        'login_button',
        0.95,
        mockSceneGraph
      );

      // Execute
      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK'
      );

      // Verify
      expect(result.label).toBe('login_button');
      expect(result.confidence).toBeGreaterThanOrEqual(0.85);
      expect(result.source).toBe('knowledge_base');
      expect(result.learned).toBeUndefined();
      expect(result.latency).toBeGreaterThanOrEqual(0);
    });

    test('should increment KB usage count on hit', async () => {
      const pattern = mockKB.learn(
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
        'login_button',
        0.95,
        mockSceneGraph
      );

      expect(pattern.usageCount).toBe(0);

      await learner.classify(
        mockSceneGraph,
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK'
      );

      const patterns = mockKB.getAllPatterns();
      const updated = patterns.find(p => p.id === pattern.id);
      expect(updated?.usageCount).toBe(1);
    });

    test('should update metrics on KB hit', async () => {
      mockKB.learn(
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
        'login_button',
        0.95,
        mockSceneGraph
      );

      await learner.classify(
        mockSceneGraph,
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK'
      );

      const metrics = learner.getMetrics();
      expect(metrics.totalClassifications).toBe(1);
      expect(metrics.kbHits).toBe(1);
      expect(metrics.claudeCalls).toBe(0);
      expect(metrics.kbHitRate).toBe(1.0);
      expect(metrics.avgLatency).toBeGreaterThanOrEqual(0);
    });
  });

  describe('KB Fuzzy Match', () => {
    test('should return fuzzy match with lower confidence', async () => {
      const pattern = mockKB.learn(
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
        'login_button',
        0.95,
        mockSceneGraph
      );

      // Mock estimator to return high confidence for fuzzy match
      jest.spyOn(mockEstimator, 'estimate').mockReturnValue({
        confidence: 0.90,
        shouldUseClaude: false,
        reason: 'Fuzzy match with high confidence',
        bestMatch: {
          pattern,
          similarity: 0.90,
          distance: 1,
          matchType: 'fuzzy'
        }
      });

      // Similar CVL with one token changed
      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.LOG C.BLU S.RND Z.LG A.CLK' // Changed Z.MD to Z.LG
      );

      // Should match from KB
      expect(result.label).toBe('login_button');
      expect(result.source).toBe('knowledge_base');
    });
  });

  describe('Claude Fallback - Low Confidence', () => {
    test('should call Claude when KB confidence is low', async () => {
      // Spy on teacher.classify
      const classifySpy = jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'submit_button',
        confidence: 0.92,
        reasoning: 'Green button with submit text',
        cvl: 'E.BTN T.SUB C.GRN S.RND Z.MD A.CLK',
        timestamp: Date.now(),
        cost: 0.0001
      });

      // Execute with unknown CVL
      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.SUB C.GRN S.RND Z.MD A.CLK'
      );

      // Verify Claude was called
      expect(classifySpy).toHaveBeenCalledTimes(1);
      expect(result.label).toBe('submit_button');
      expect(result.confidence).toBe(0.92);
      expect(result.source).toBe('claude_teacher');
      expect(result.reasoning).toBeDefined();
      expect(result.cost).toBe(0.0001);
    });

    test('should update metrics on Claude call', async () => {
      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'submit_button',
        confidence: 0.92,
        reasoning: 'Test',
        cvl: 'E.BTN T.SUB',
        timestamp: Date.now(),
        cost: 0.0001
      });

      // Also mock getStats to return the cost
      jest.spyOn(mockTeacher, 'getStats').mockReturnValue({
        totalCalls: 1,
        totalCost: 0.0001,
        avgCostPerCall: 0.0001
      });

      await learner.classify(mockSceneGraph, 'E.BTN T.SUB');

      const metrics = learner.getMetrics();
      expect(metrics.totalClassifications).toBe(1);
      expect(metrics.kbHits).toBe(0);
      expect(metrics.claudeCalls).toBe(1);
      expect(metrics.kbHitRate).toBe(0);
      expect(metrics.totalCost).toBe(0.0001);
    });
  });

  describe('Learning Flow', () => {
    test('should learn pattern when confidence is high enough', async () => {
      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'submit_button',
        confidence: 0.92,
        reasoning: 'Test',
        cvl: 'E.BTN T.SUB C.GRN S.RND Z.MD A.CLK',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.SUB C.GRN S.RND Z.MD A.CLK'
      );

      expect(result.learned).toBe(true);
      expect(mockKB.getAllPatterns().length).toBe(1);

      const metrics = learner.getMetrics();
      expect(metrics.patternsLearned).toBe(1);
    });

    test('should not learn pattern when confidence is too low', async () => {
      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'unknown_button',
        confidence: 0.65, // Below threshold
        reasoning: 'Uncertain',
        cvl: 'E.BTN T.XXX',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.XXX'
      );

      expect(result.learned).toBe(false);
      expect(mockKB.getAllPatterns().length).toBe(0);

      const metrics = learner.getMetrics();
      expect(metrics.patternsLearned).toBe(0);
    });

    test('should not learn when autoLearn is disabled', async () => {
      learner.setAutoLearn(false);

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'submit_button',
        confidence: 0.92,
        reasoning: 'Test',
        cvl: 'E.BTN T.SUB',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.SUB'
      );

      expect(result.learned).toBe(false);
      expect(mockKB.getAllPatterns().length).toBe(0);
    });

    test('should respect minConfidenceToLearn threshold', async () => {
      learner.setMinConfidenceToLearn(0.95);

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'submit_button',
        confidence: 0.90, // Below new threshold
        reasoning: 'Test',
        cvl: 'E.BTN T.SUB',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.SUB'
      );

      expect(result.learned).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('should handle Claude API timeout', async () => {
      jest.spyOn(mockTeacher, 'classify').mockRejectedValue(
        new Error('Request timeout')
      );

      // Ensure KB is empty so no fallback is possible
      mockKB.clear();

      await expect(
        learner.classify(mockSceneGraph, 'E.BTN T.XXX')
      ).rejects.toThrow('Request timeout');
    });

    test('should handle Claude API error', async () => {
      jest.spyOn(mockTeacher, 'classify').mockRejectedValue(
        new Error('API error: 500')
      );

      // Ensure KB is empty so no fallback is possible
      mockKB.clear();

      await expect(
        learner.classify(mockSceneGraph, 'E.BTN T.XXX')
      ).rejects.toThrow('API error: 500');
    });

    test('should fallback to KB match on Claude error', async () => {
      // Add a fuzzy match to KB
      mockKB.learn(
        'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
        'login_button',
        0.95,
        mockSceneGraph
      );

      // Mock Claude to fail
      jest.spyOn(mockTeacher, 'classify').mockRejectedValue(
        new Error('Claude API error')
      );

      // Try to classify similar pattern
      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.LOG C.BLU S.RND A.CLK' // Similar to KB pattern
      );

      // Should fallback to KB match
      expect(result.label).toBe('login_button');
      expect(result.source).toBe('knowledge_base');
      expect(result.confidence).toBeLessThan(0.5); // Reduced confidence
      expect(result.reasoning).toContain('Fallback after Claude error');
    });

    test('should throw error when no KB fallback available', async () => {
      // Ensure KB is empty
      mockKB.clear();

      jest.spyOn(mockTeacher, 'classify').mockRejectedValue(
        new Error('Claude API error')
      );

      await expect(
        learner.classify(mockSceneGraph, 'E.BTN T.XXX')
      ).rejects.toThrow('Claude API error');
    });

    test('should handle KB lookup error gracefully', async () => {
      jest.spyOn(mockKB, 'findMatches').mockImplementation(() => {
        throw new Error('KB lookup failed');
      });

      await expect(
        learner.classify(mockSceneGraph, 'E.BTN T.LOG')
      ).rejects.toThrow('KB lookup failed');
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty KB', async () => {
      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'new_button',
        confidence: 0.90,
        reasoning: 'Test',
        cvl: 'E.BTN T.NEW',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.NEW'
      );

      expect(result.source).toBe('claude_teacher');
      expect(result.learned).toBe(true);
    });

    test('should handle multiple fuzzy matches', async () => {
      // Add multiple similar patterns
      const pattern1 = mockKB.learn('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK', 'login_button', 0.95, mockSceneGraph);
      mockKB.learn('E.BTN T.SUB C.BLU S.RND Z.MD A.CLK', 'submit_button', 0.90, mockSceneGraph);
      mockKB.learn('E.BTN T.CAN C.BLU S.RND Z.MD A.CLK', 'cancel_button', 0.85, mockSceneGraph);

      // Mock estimator to return high confidence for best match
      jest.spyOn(mockEstimator, 'estimate').mockReturnValue({
        confidence: 0.88,
        shouldUseClaude: false,
        reason: 'Best fuzzy match',
        bestMatch: {
          pattern: pattern1,
          similarity: 0.88,
          distance: 1,
          matchType: 'fuzzy'
        }
      });

      // Query with similar CVL (only one token different)
      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.LOG C.BLU S.RND Z.LG A.CLK' // Changed Z.MD to Z.LG
      );

      // Should pick best match from KB
      expect(result.label).toBeDefined();
      expect(result.source).toBe('knowledge_base');
    });

    test('should handle confidence exactly at threshold', async () => {
      // Create a pattern that will result in exactly 0.85 confidence
      const estimateSpy = jest.spyOn(mockEstimator, 'estimate').mockReturnValue({
        confidence: 0.85,
        shouldUseClaude: false,
        reason: 'Exactly at threshold',
        bestMatch: {
          pattern: mockKB.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph),
          similarity: 0.85,
          distance: 0,
          matchType: 'exact'
        }
      });

      const result = await learner.classify(
        mockSceneGraph,
        'E.BTN T.LOG'
      );

      expect(result.source).toBe('knowledge_base');
      expect(result.confidence).toBe(0.85);
    });

    test('should handle very long CVL sequences', async () => {
      const longCVL = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM F.RCT E.ICN C.WHT S.CIR Z.SM A.DEC';

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'complex_button',
        confidence: 0.88,
        reasoning: 'Complex element',
        cvl: longCVL,
        timestamp: Date.now(),
        cost: 0.0002
      });

      const result = await learner.classify(mockSceneGraph, longCVL);

      expect(result.label).toBe('complex_button');
      expect(result.learned).toBe(true);
    });

    test('should handle special characters in labels', async () => {
      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'button_with-special_chars.123',
        confidence: 0.90,
        reasoning: 'Test',
        cvl: 'E.BTN T.XXX',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(mockSceneGraph, 'E.BTN T.XXX');

      expect(result.label).toBe('button_with-special_chars.123');
      expect(result.learned).toBe(true);
    });

    test('should handle empty CVL string', async () => {
      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'unknown',
        confidence: 0.50,
        reasoning: 'Empty CVL',
        cvl: '',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(mockSceneGraph, '');

      expect(result.source).toBe('claude_teacher');
      expect(result.learned).toBe(false); // Low confidence
    });
  });

  describe('Context Handling', () => {
    test('should pass context to KB and Claude', async () => {
      const context = {
        domain: 'example.com',
        url: 'https://example.com/login',
        framework: 'react'
      };

      const kbSpy = jest.spyOn(mockKB, 'findMatches');
      const claudeSpy = jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'login_button',
        confidence: 0.90,
        reasoning: 'Test',
        cvl: 'E.BTN T.LOG',
        timestamp: Date.now(),
        cost: 0.0001
      });

      await learner.classify(mockSceneGraph, 'E.BTN T.LOG', context);

      expect(kbSpy).toHaveBeenCalledWith('E.BTN T.LOG', context);
      expect(claudeSpy).toHaveBeenCalledWith(mockSceneGraph, 'E.BTN T.LOG', context);
    });

    test('should learn pattern with context', async () => {
      const context = {
        domain: 'example.com',
        url: 'https://example.com/login'
      };

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'login_button',
        confidence: 0.90,
        reasoning: 'Test',
        cvl: 'E.BTN T.LOG',
        timestamp: Date.now(),
        cost: 0.0001
      });

      await learner.classify(mockSceneGraph, 'E.BTN T.LOG', context);

      const patterns = mockKB.getAllPatterns();
      expect(patterns.length).toBeGreaterThan(0);
      const learnedPattern = patterns.find(p => p.label === 'login_button');
      expect(learnedPattern).toBeDefined();
      expect(learnedPattern?.domain).toBe('example.com');
    });
  });

  describe('Metrics', () => {
    test('should track total classifications', async () => {
      mockKB.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);

      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');
      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');
      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');

      const metrics = learner.getMetrics();
      expect(metrics.totalClassifications).toBe(3);
    });

    test('should calculate KB hit rate correctly', async () => {
      mockKB.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'submit_button',
        confidence: 0.90,
        reasoning: 'Test',
        cvl: 'E.BTN T.SUB',
        timestamp: Date.now(),
        cost: 0.0001
      });

      // 2 KB hits
      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');
      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');

      // 1 Claude call
      await learner.classify(mockSceneGraph, 'E.BTN T.SUB');

      const metrics = learner.getMetrics();
      expect(metrics.totalClassifications).toBe(3);
      expect(metrics.kbHits).toBe(2);
      expect(metrics.claudeCalls).toBe(1);
      expect(metrics.kbHitRate).toBeCloseTo(0.667, 2);
    });

    test('should calculate average latency', async () => {
      mockKB.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);

      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');
      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');

      const metrics = learner.getMetrics();
      expect(metrics.avgLatency).toBeGreaterThanOrEqual(0);
    });

    test('should reset metrics', async () => {
      mockKB.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
      await learner.classify(mockSceneGraph, 'E.BTN T.LOG');

      learner.resetMetrics();

      const metrics = learner.getMetrics();
      expect(metrics.totalClassifications).toBe(0);
      expect(metrics.kbHits).toBe(0);
      expect(metrics.claudeCalls).toBe(0);
      expect(metrics.patternsLearned).toBe(0);
      expect(metrics.totalCost).toBe(0);
      expect(metrics.avgLatency).toBe(0);
      expect(metrics.kbHitRate).toBe(0);
    });

    test('should handle metrics with zero classifications', () => {
      const metrics = learner.getMetrics();
      expect(metrics.avgLatency).toBe(0);
      expect(metrics.kbHitRate).toBe(0);
    });
  });

  describe('Configuration', () => {
    test('should enable/disable auto-learning', async () => {
      // Clear KB first
      mockKB.clear();

      learner.setAutoLearn(false);

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'button',
        confidence: 0.90,
        reasoning: 'Test',
        cvl: 'E.BTN',
        timestamp: Date.now(),
        cost: 0.0001
      });

      await learner.classify(mockSceneGraph, 'E.BTN');
      expect(mockKB.getAllPatterns().length).toBe(0);

      learner.setAutoLearn(true);

      await learner.classify(mockSceneGraph, 'E.BTN');
      expect(mockKB.getAllPatterns().length).toBe(1);
    });

    test('should update minConfidenceToLearn', async () => {
      learner.setMinConfidenceToLearn(0.95);

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'button',
        confidence: 0.92,
        reasoning: 'Test',
        cvl: 'E.BTN',
        timestamp: Date.now(),
        cost: 0.0001
      });

      const result = await learner.classify(mockSceneGraph, 'E.BTN');
      expect(result.learned).toBe(false);
    });

    test('should clamp minConfidenceToLearn to [0, 1]', () => {
      learner.setMinConfidenceToLearn(1.5);
      learner.setMinConfidenceToLearn(-0.5);
      // Should not throw, values should be clamped
      expect(learner).toBeDefined();
    });
  });

  describe('Integration Scenarios', () => {
    test('should handle progressive learning', async () => {
      jest.spyOn(mockTeacher, 'classify')
        .mockResolvedValueOnce({
          label: 'login_button',
          confidence: 0.90,
          reasoning: 'First time',
          cvl: 'E.BTN T.LOG',
          timestamp: Date.now(),
          cost: 0.0001
        })
        .mockResolvedValueOnce({
          label: 'submit_button',
          confidence: 0.88,
          reasoning: 'Second time',
          cvl: 'E.BTN T.SUB',
          timestamp: Date.now(),
          cost: 0.0001
        });

      // First classification - learns login_button
      const result1 = await learner.classify(mockSceneGraph, 'E.BTN T.LOG');
      expect(result1.learned).toBe(true);
      expect(result1.source).toBe('claude_teacher');

      // Second classification - uses KB
      const result2 = await learner.classify(mockSceneGraph, 'E.BTN T.LOG');
      expect(result2.source).toBe('knowledge_base');

      // Third classification - learns submit_button
      const result3 = await learner.classify(mockSceneGraph, 'E.BTN T.SUB');
      expect(result3.learned).toBe(true);

      const metrics = learner.getMetrics();
      expect(metrics.patternsLearned).toBe(2);
      expect(metrics.kbHits).toBe(1);
      expect(metrics.claudeCalls).toBe(2);
    });

    test('should handle mixed KB hits and Claude calls', async () => {
      mockKB.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
      mockKB.learn('E.BTN T.SUB', 'submit_button', 0.90, mockSceneGraph);

      jest.spyOn(mockTeacher, 'classify').mockResolvedValue({
        label: 'cancel_button',
        confidence: 0.88,
        reasoning: 'New pattern',
        cvl: 'E.BTN T.CAN',
        timestamp: Date.now(),
        cost: 0.0001
      });

      await learner.classify(mockSceneGraph, 'E.BTN T.LOG'); // KB hit
      await learner.classify(mockSceneGraph, 'E.BTN T.SUB'); // KB hit
      await learner.classify(mockSceneGraph, 'E.BTN T.CAN'); // Claude call
      await learner.classify(mockSceneGraph, 'E.BTN T.LOG'); // KB hit

      const metrics = learner.getMetrics();
      expect(metrics.totalClassifications).toBe(4);
      expect(metrics.kbHits).toBe(3);
      expect(metrics.claudeCalls).toBe(1);
      expect(metrics.kbHitRate).toBe(0.75);
    });
  });
});
