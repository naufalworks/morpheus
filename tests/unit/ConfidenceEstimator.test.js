"use strict";
/**
 * ConfidenceEstimator Tests
 * Tests confidence estimation and Claude trigger logic
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ConfidenceEstimator_1 = require("../../src/core/ConfidenceEstimator");
describe('ConfidenceEstimator', () => {
    let estimator;
    // Mock scene graph
    const mockSceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: 'rgb(30, 144, 255)', color: 'rgb(255, 255, 255)', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn', 'btn-primary'], role: 'button', parent: 'form', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'], disabled: false }
    };
    // Mock pattern
    const createMockPattern = (overrides) => ({
        id: 'pattern_1',
        cvl: 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK',
        label: 'login_button',
        confidence: 0.95,
        sceneGraph: mockSceneGraph,
        domain: 'example.com',
        framework: 'react',
        learnedFrom: 'claude',
        timestamp: Date.now(),
        usageCount: 5,
        metadata: { validated: true },
        ...overrides
    });
    beforeEach(() => {
        estimator = new ConfidenceEstimator_1.ConfidenceEstimator();
    });
    describe('Basic Functionality', () => {
        test('should be instantiable', () => {
            expect(estimator).toBeDefined();
            expect(estimator).toBeInstanceOf(ConfidenceEstimator_1.ConfidenceEstimator);
        });
        test('should have estimate method', () => {
            expect(typeof estimator.estimate).toBe('function');
        });
        test('should have threshold methods', () => {
            expect(typeof estimator.setThreshold).toBe('function');
            expect(typeof estimator.getThreshold).toBe('function');
        });
    });
    describe('Configuration', () => {
        test('should use default threshold (0.85)', () => {
            expect(estimator.getThreshold()).toBe(0.85);
        });
        test('should accept custom threshold', () => {
            const customEstimator = new ConfidenceEstimator_1.ConfidenceEstimator({ threshold: 0.90 });
            expect(customEstimator.getThreshold()).toBe(0.90);
        });
        test('should update threshold', () => {
            estimator.setThreshold(0.80);
            expect(estimator.getThreshold()).toBe(0.80);
        });
        test('should clamp threshold to [0, 1]', () => {
            estimator.setThreshold(1.5);
            expect(estimator.getThreshold()).toBe(1.0);
            estimator.setThreshold(-0.5);
            expect(estimator.getThreshold()).toBe(0.0);
        });
    });
    describe('No Matches', () => {
        test('should return low confidence for no matches', () => {
            const result = estimator.estimate([]);
            expect(result.confidence).toBe(0);
            expect(result.shouldUseClaude).toBe(true);
            expect(result.reason).toContain('No matching patterns');
            expect(result.bestMatch).toBeUndefined();
        });
    });
    describe('Exact Match', () => {
        test('should return high confidence for exact match', () => {
            const match = {
                pattern: createMockPattern(),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const result = estimator.estimate([match]);
            expect(result.confidence).toBeGreaterThanOrEqual(0.85);
            expect(result.shouldUseClaude).toBe(false);
            expect(result.reason).toContain('High confidence');
            expect(result.reason).toContain('exact match');
            expect(result.bestMatch).toBe(match);
        });
        test('should boost confidence for high usage count', () => {
            const lowUsageMatch = {
                pattern: createMockPattern({ usageCount: 1 }),
                similarity: 0.90,
                distance: 0,
                matchType: 'exact'
            };
            const highUsageMatch = {
                pattern: createMockPattern({ usageCount: 10 }),
                similarity: 0.90,
                distance: 0,
                matchType: 'exact'
            };
            const lowResult = estimator.estimate([lowUsageMatch]);
            const highResult = estimator.estimate([highUsageMatch]);
            expect(highResult.confidence).toBeGreaterThan(lowResult.confidence);
        });
    });
    describe('Fuzzy Match', () => {
        test('should return lower confidence for fuzzy match', () => {
            const fuzzyMatch = {
                pattern: createMockPattern(),
                similarity: 0.85,
                distance: 2,
                matchType: 'fuzzy'
            };
            const result = estimator.estimate([fuzzyMatch]);
            expect(result.confidence).toBeLessThan(0.85);
            expect(result.shouldUseClaude).toBe(true);
            expect(result.reason).toContain('Low confidence');
            expect(result.reason).toContain('fuzzy match');
        });
        test('should trigger Claude for low similarity fuzzy match', () => {
            const lowSimilarityMatch = {
                pattern: createMockPattern(),
                similarity: 0.70,
                distance: 3,
                matchType: 'fuzzy'
            };
            const result = estimator.estimate([lowSimilarityMatch]);
            expect(result.shouldUseClaude).toBe(true);
            expect(result.reason).toContain('low similarity');
        });
    });
    describe('Domain Match', () => {
        test('should boost confidence for domain match', () => {
            const domainMatch = {
                pattern: createMockPattern({ domain: 'example.com' }),
                similarity: 0.80,
                distance: 2,
                matchType: 'domain'
            };
            const result = estimator.estimate([domainMatch]);
            expect(result.confidence).toBeGreaterThan(0.80 * 0.95); // Base + boost
            expect(result.bestMatch).toBe(domainMatch);
        });
    });
    describe('Framework Match', () => {
        test('should boost confidence for framework match', () => {
            const frameworkMatch = {
                pattern: createMockPattern({ framework: 'react' }),
                similarity: 0.80,
                distance: 2,
                matchType: 'framework'
            };
            const result = estimator.estimate([frameworkMatch]);
            expect(result.confidence).toBeGreaterThan(0.80 * 0.95); // Base + boost
            expect(result.bestMatch).toBe(frameworkMatch);
        });
    });
    describe('Pattern Validation', () => {
        test('should penalize unvalidated patterns', () => {
            const validatedMatch = {
                pattern: createMockPattern({ metadata: { validated: true }, usageCount: 0 }),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const unvalidatedMatch = {
                pattern: createMockPattern({ metadata: { validated: false }, usageCount: 0 }),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const validatedResult = estimator.estimate([validatedMatch]);
            const unvalidatedResult = estimator.estimate([unvalidatedMatch]);
            expect(validatedResult.confidence).toBeGreaterThan(unvalidatedResult.confidence);
            // Unvalidated pattern gets 0.85 penalty, so 1.0 * 0.85 = 0.85
            expect(unvalidatedResult.confidence).toBe(0.85);
        });
    });
    describe('Pattern Confidence', () => {
        test('should penalize low pattern confidence', () => {
            const highConfMatch = {
                pattern: createMockPattern({ confidence: 0.95 }),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const lowConfMatch = {
                pattern: createMockPattern({ confidence: 0.70 }),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const highResult = estimator.estimate([highConfMatch]);
            const lowResult = estimator.estimate([lowConfMatch]);
            expect(highResult.confidence).toBeGreaterThan(lowResult.confidence);
            expect(lowResult.reason).toContain('low pattern confidence');
        });
    });
    describe('Multiple Matches', () => {
        test('should use best match (first in array)', () => {
            const bestMatch = {
                pattern: createMockPattern({ label: 'best' }),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const worseMatch = {
                pattern: createMockPattern({ label: 'worse' }),
                similarity: 0.80,
                distance: 2,
                matchType: 'fuzzy'
            };
            const result = estimator.estimate([bestMatch, worseMatch]);
            expect(result.bestMatch).toBe(bestMatch);
            expect(result.bestMatch?.pattern.label).toBe('best');
        });
    });
    describe('Threshold Behavior', () => {
        test('should trigger Claude when confidence < threshold', () => {
            estimator.setThreshold(0.90);
            const match = {
                pattern: createMockPattern(),
                similarity: 0.85,
                distance: 1,
                matchType: 'fuzzy'
            };
            const result = estimator.estimate([match]);
            expect(result.confidence).toBeLessThan(0.90);
            expect(result.shouldUseClaude).toBe(true);
        });
        test('should not trigger Claude when confidence >= threshold', () => {
            estimator.setThreshold(0.80);
            const match = {
                pattern: createMockPattern(),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const result = estimator.estimate([match]);
            expect(result.confidence).toBeGreaterThanOrEqual(0.80);
            expect(result.shouldUseClaude).toBe(false);
        });
    });
    describe('Confidence Clamping', () => {
        test('should clamp confidence to [0, 1]', () => {
            // Create scenario that could exceed 1.0
            const perfectMatch = {
                pattern: createMockPattern({ usageCount: 100, confidence: 1.0 }),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const result = estimator.estimate([perfectMatch]);
            expect(result.confidence).toBeLessThanOrEqual(1.0);
            expect(result.confidence).toBeGreaterThanOrEqual(0.0);
        });
    });
    describe('Reason Generation', () => {
        test('should generate clear reason for high confidence', () => {
            const match = {
                pattern: createMockPattern(),
                similarity: 1.0,
                distance: 0,
                matchType: 'exact'
            };
            const result = estimator.estimate([match]);
            expect(result.reason).toContain('High confidence');
            expect(result.reason).toContain('exact match');
            expect(result.reason).toContain('1.00 similarity');
        });
        test('should generate clear reason for low confidence', () => {
            const match = {
                pattern: createMockPattern({ usageCount: 1, confidence: 0.70 }),
                similarity: 0.75,
                distance: 2,
                matchType: 'fuzzy'
            };
            const result = estimator.estimate([match]);
            expect(result.reason).toContain('Low confidence');
            expect(result.reason).toContain('fuzzy match');
            expect(result.reason).toContain('low similarity');
            expect(result.reason).toContain('low usage count');
            expect(result.reason).toContain('low pattern confidence');
        });
    });
});
//# sourceMappingURL=ConfidenceEstimator.test.js.map