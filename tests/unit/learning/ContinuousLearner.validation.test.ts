/**
 * ContinuousLearner Validation Tests
 *
 * Tests validation rules for pattern learning:
 * - Confidence thresholds
 * - Pattern confirmations
 * - CVL quality validation
 * - Conflict resolution
 */

import { ContinuousLearner } from '../../../src/learning/ContinuousLearner';
import { KnowledgeBase } from '../../../src/learning/KnowledgeBase';
import { ClaudeTeacher, ClassificationResult } from '../../../src/learning/ClaudeTeacher';
import { ConfidenceEstimator } from '../../../src/core/ConfidenceEstimator';
import type { SceneGraph } from '../../../src/types/SceneGraph';

// Mock ClaudeTeacher
class MockClaudeTeacher extends ClaudeTeacher {
  private mockResult: ClassificationResult | null = null;

  setMockResult(result: ClassificationResult) {
    this.mockResult = result;
  }

  async classify(sceneGraph: SceneGraph, cvl: string, context?: any): Promise<ClassificationResult> {
    if (!this.mockResult) {
      throw new Error('Mock result not set');
    }
    return this.mockResult;
  }
}

describe('ContinuousLearner Validation Rules', () => {
  let learner: ContinuousLearner;
  let kb: KnowledgeBase;
  let teacher: MockClaudeTeacher;
  let estimator: ConfidenceEstimator;

  // Helper to create mock classification results
  const createMockResult = (label: string, confidence: number, reasoning: string, cvl: string = ''): ClassificationResult => ({
    label,
    confidence,
    reasoning,
    cvl,
    timestamp: Date.now()
  });

  const mockSceneGraph: SceneGraph = {
    geometry: {
      x: 100,
      y: 200,
      width: 120,
      height: 40,
      aspectRatio: 3,
      borderRadius: 4
    },
    appearance: {
      backgroundColor: '#007bff',
      color: '#ffffff',
      border: '1px solid #007bff',
      boxShadow: 'none',
      opacity: 1
    },
    content: {
      text: 'Login',
      textLength: 5,
      fontSize: 14,
      fontWeight: 'bold',
      hasIcon: false
    },
    structure: {
      tagName: 'button',
      classes: ['btn', 'btn-primary'],
      role: 'button',
      ariaLabel: 'Login',
      parent: 'form',
      siblings: 2,
      depth: 3
    },
    behavior: {
      clickable: true,
      hoverable: true,
      focusable: true,
      eventListeners: ['click']
    }
  };

  beforeEach(() => {
    // Use unique storage path for each test to avoid cross-test contamination
    kb = new KnowledgeBase(':memory:');
    kb.clear(); // Clear any loaded patterns

    teacher = new MockClaudeTeacher();
    estimator = new ConfidenceEstimator();

    learner = new ContinuousLearner({
      knowledgeBase: kb,
      claudeTeacher: teacher,
      confidenceEstimator: estimator,
      autoLearn: true,
      minConfidenceToStore: 0.90
    });

    // Reset metrics
    learner.resetMetrics();
  });

  describe('Confidence Threshold Validation', () => {
    test('should NOT store pattern with confidence < 0.90', async () => {
      const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';

      teacher.setMockResult(createMockResult(
        'login_button',
        0.85, // Below threshold
        'Looks like a login button',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);

      expect(result.learned).toBe(false);
      expect(kb.getStats().totalPatterns).toBe(0);
    });

    test('should store pattern with confidence >= 0.90', async () => {
      const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';

      teacher.setMockResult(createMockResult(
        'login_button',
        0.92, // Above threshold
        'Clear login button',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);

      expect(result.learned).toBe(true);
      expect(kb.getStats().totalPatterns).toBe(1);
    });

    test('should store pattern with confidence = 0.90 (boundary)', async () => {
      const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';

      teacher.setMockResult(createMockResult(
        'login_button',
        0.90, // Exactly at threshold
        'Login button',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);

      expect(result.learned).toBe(true);
      expect(kb.getStats().totalPatterns).toBe(1);
    });
  });

  describe('CVL Quality Validation', () => {
    test('should reject CVL with < 3 tokens', async () => {
      const cvl = 'E.BTN T.LOG'; // Only 2 tokens

      teacher.setMockResult(createMockResult(
        'button',
        0.95,
        'Button element',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);

      expect(result.learned).toBe(false);
      expect(kb.getStats().totalPatterns).toBe(0);
    });

    test('should reject CVL without element type token (E.*)', async () => {
      const cvl = 'T.LOG C.BLU S.RND Z.MD'; // No E.* token

      teacher.setMockResult(createMockResult(
        'login_element',
        0.95,
        'Login element',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);

      expect(result.learned).toBe(false);
      expect(kb.getStats().totalPatterns).toBe(0);
    });

    test('should accept valid CVL with 3+ tokens and element type', async () => {
      const cvl = 'E.BTN T.LOG C.BLU'; // 3 tokens, has E.*

      teacher.setMockResult(createMockResult(
        'login_button',
        0.95,
        'Login button',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);

      expect(result.learned).toBe(true);
      expect(kb.getStats().totalPatterns).toBe(1);
    });
  });

  describe('Duplicate Pattern Handling', () => {
    test('should NOT create duplicate for exact match with same label', async () => {
      const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';

      // First classification - should learn
      teacher.setMockResult(createMockResult(
        'login_button',
        0.95,
        'Login button',
        cvl
      ));

      const result1 = await learner.classify(mockSceneGraph, cvl);
      expect(result1.learned).toBe(true);
      expect(kb.getStats().totalPatterns).toBe(1);

      // Second classification - KB will return existing pattern with high confidence
      // Claude won't be called, so learned will be undefined
      const result2 = await learner.classify(mockSceneGraph, cvl);
      expect(result2.source).toBe('knowledge_base'); // Returned from KB
      expect(result2.learned).toBeUndefined(); // Not learned (KB hit)
      expect(kb.getStats().totalPatterns).toBe(1); // Still 1 pattern
    });

    test('should increment confirmations for duplicate pattern', async () => {
      const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';

      // First classification
      teacher.setMockResult(createMockResult(
        'login_button',
        0.95,
        'Login button',
        cvl
      ));

      await learner.classify(mockSceneGraph, cvl);

      // Get the pattern
      const matches1 = kb.findMatches(cvl, {});
      expect(matches1[0].pattern.confirmations).toBeUndefined(); // Initial state

      // Second classification - KB will return exact match and increment confirmations
      // No need to force Claude call - confirmations increment on KB hit
      const result2 = await learner.classify(mockSceneGraph, cvl);
      expect(result2.source).toBe('knowledge_base'); // Returned from KB

      const matches2 = kb.findMatches(cvl, {});
      expect(matches2[0].pattern.confirmations).toBe(2);
    });
  });

  describe('Conflict Resolution', () => {
    test('should reject conflicting pattern with confidence < 0.95', async () => {
      const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';

      // First classification
      teacher.setMockResult(createMockResult(
        'login_button',
        0.95,
        'Login button',
        cvl
      ));

      await learner.classify(mockSceneGraph, cvl);
      expect(kb.getStats().totalPatterns).toBe(1);

      // Lower the stored pattern confidence below 0.85 to trigger Claude
      const patterns = kb.getAllPatterns();
      patterns[0].confidence = 0.80; // Below 0.85 threshold

      // Second classification with different label
      teacher.setMockResult(createMockResult(
        'submit_button',
        0.92, // Below 0.95 threshold for conflicts
        'Submit button',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);
      expect(result.learned).toBe(false);
      expect(kb.getStats().totalPatterns).toBe(1); // Still 1 pattern
    });

    test('should accept conflicting pattern with confidence >= 0.95', async () => {
      const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';

      // First classification
      teacher.setMockResult(createMockResult(
        'login_button',
        0.95,
        'Login button',
        cvl
      ));

      await learner.classify(mockSceneGraph, cvl);
      expect(kb.getStats().totalPatterns).toBe(1);

      // Lower the stored pattern confidence below 0.85 to trigger Claude
      const patterns = kb.getAllPatterns();
      patterns[0].confidence = 0.80;

      // Second classification with high confidence
      teacher.setMockResult(createMockResult(
        'submit_button',
        0.96, // Above 0.95 threshold
        'Actually a submit button',
        cvl
      ));

      const result = await learner.classify(mockSceneGraph, cvl);
      expect(result.learned).toBe(true);
      expect(kb.getStats().totalPatterns).toBe(2); // Now 2 patterns
    });
  });

  describe('Metrics Tracking', () => {
    test('should track patterns learned correctly', async () => {
      const cvl1 = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK';
      const cvl2 = 'E.BTN T.SIG C.GRN S.RND Z.MD A.CLK';

      // Learn first pattern
      teacher.setMockResult(createMockResult(
        'login_button',
        0.95,
        'Login button',
        cvl1
      ));
      await learner.classify(mockSceneGraph, cvl1);

      // Learn second pattern
      teacher.setMockResult(createMockResult(
        'signup_button',
        0.95,
        'Signup button',
        cvl2
      ));
      await learner.classify(mockSceneGraph, cvl2);

      // Try to learn low confidence pattern (should fail)
      teacher.setMockResult(createMockResult(
        'other_button',
        0.85,
        'Other button',
        'E.BTN T.OTH C.RED'
      ));
      await learner.classify(mockSceneGraph, 'E.BTN T.OTH C.RED');

      const metrics = learner.getMetrics();
      expect(metrics.patternsLearned).toBe(2); // Only 2 learned
      expect(metrics.claudeCalls).toBe(3); // All 3 called Claude
    });
  });
});
