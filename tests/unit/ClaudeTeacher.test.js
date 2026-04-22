"use strict";
/**
 * ClaudeTeacher Tests
 * Tests Claude API integration and classification
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ClaudeTeacher_1 = require("../../src/learning/ClaudeTeacher");
describe('ClaudeTeacher', () => {
    let teacher;
    // Mock scene graph
    const mockSceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: 'rgb(30, 144, 255)', color: 'rgb(255, 255, 255)', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 14, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'button', classes: ['btn', 'btn-primary'], role: 'button', parent: 'form', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click'], disabled: false },
        framework: { name: 'react', component: 'LoginButton', version: '18.2.0' }
    };
    beforeEach(() => {
        teacher = new ClaudeTeacher_1.ClaudeTeacher({
            timeout: 15000 // 15 second timeout for tests
        });
    });
    describe('Basic Functionality', () => {
        test('should be instantiable', () => {
            expect(teacher).toBeDefined();
            expect(teacher).toBeInstanceOf(ClaudeTeacher_1.ClaudeTeacher);
        });
        test('should have classify method', () => {
            expect(typeof teacher.classify).toBe('function');
        });
        test('should have getStats method', () => {
            expect(typeof teacher.getStats).toBe('function');
        });
        test('should have resetStats method', () => {
            expect(typeof teacher.resetStats).toBe('function');
        });
    });
    describe('Configuration', () => {
        test('should use default config', () => {
            const defaultTeacher = new ClaudeTeacher_1.ClaudeTeacher();
            expect(defaultTeacher).toBeDefined();
        });
        test('should accept custom config', () => {
            const customTeacher = new ClaudeTeacher_1.ClaudeTeacher({
                apiUrl: 'http://custom-url.com',
                model: 'custom-model',
                temperature: 0.5,
                maxTokens: 1000,
                timeout: 20000
            });
            expect(customTeacher).toBeDefined();
        });
    });
    describe('Statistics', () => {
        test('should start with zero stats', () => {
            const stats = teacher.getStats();
            expect(stats.totalCalls).toBe(0);
            expect(stats.totalCost).toBe(0);
            expect(stats.avgCostPerCall).toBe(0);
        });
        test('should reset stats', () => {
            teacher.resetStats();
            const stats = teacher.getStats();
            expect(stats.totalCalls).toBe(0);
            expect(stats.totalCost).toBe(0);
        });
    });
    describe('Classification (Integration)', () => {
        // These tests require actual API access
        // Skip if API is not available
        test('should classify login button', async () => {
            try {
                const result = await teacher.classify(mockSceneGraph, 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM', { domain: 'example.com', url: 'https://example.com/login' });
                expect(result).toBeDefined();
                expect(result.label).toBeDefined();
                expect(typeof result.label).toBe('string');
                expect(result.confidence).toBeGreaterThanOrEqual(0);
                expect(result.confidence).toBeLessThanOrEqual(1);
                expect(result.reasoning).toBeDefined();
                expect(result.cvl).toBe('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM');
                expect(result.timestamp).toBeDefined();
                expect(result.cost).toBeGreaterThan(0);
                // Check stats updated
                const stats = teacher.getStats();
                expect(stats.totalCalls).toBe(1);
                expect(stats.totalCost).toBeGreaterThan(0);
            }
            catch (error) {
                // Skip test if API is not available
                if (error instanceof Error && (error.message.includes('fetch') || error.message.includes('ECONNREFUSED'))) {
                    console.warn('Skipping test: API not available');
                    return;
                }
                throw error;
            }
        }, 20000); // 20 second timeout
        test('should classify submit button', async () => {
            try {
                const submitSceneGraph = {
                    ...mockSceneGraph,
                    content: { ...mockSceneGraph.content, text: 'Submit' },
                    appearance: { ...mockSceneGraph.appearance, backgroundColor: 'rgb(34, 197, 94)' }
                };
                const result = await teacher.classify(submitSceneGraph, 'E.BTN T.SUB C.GRN S.RND Z.MD A.CLK X.FRM');
                expect(result).toBeDefined();
                expect(result.label).toBeDefined();
                expect(result.confidence).toBeGreaterThanOrEqual(0);
                expect(result.confidence).toBeLessThanOrEqual(1);
            }
            catch (error) {
                if (error instanceof Error && (error.message.includes('fetch') || error.message.includes('ECONNREFUSED'))) {
                    console.warn('Skipping test: API not available');
                    return;
                }
                throw error;
            }
        }, 20000);
        test('should classify search input', async () => {
            try {
                const searchSceneGraph = {
                    geometry: { width: 300, height: 40, aspectRatio: 7.5, borderRadius: 20, x: 0, y: 0 },
                    appearance: { backgroundColor: 'rgb(255, 255, 255)', color: 'rgb(0, 0, 0)', border: '1px solid rgb(229, 231, 235)', boxShadow: 'none', opacity: 1 },
                    content: { text: '', textLength: 0, fontSize: 14, fontWeight: '400', hasIcon: true, iconType: 'search', placeholder: 'Search...' },
                    structure: { tagName: 'input', classes: ['search-input'], role: 'searchbox', ariaLabel: 'Search', parent: 'div', siblings: 1, depth: 3 },
                    behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: ['input', 'focus'], disabled: false },
                    framework: { name: 'react', component: 'SearchInput' }
                };
                const result = await teacher.classify(searchSceneGraph, 'E.INP T.SEA C.WHT S.RND Z.MD A.TYP X.HDR');
                expect(result).toBeDefined();
                expect(result.label).toBeDefined();
                expect(result.confidence).toBeGreaterThanOrEqual(0);
                expect(result.confidence).toBeLessThanOrEqual(1);
            }
            catch (error) {
                if (error instanceof Error && (error.message.includes('fetch') || error.message.includes('ECONNREFUSED'))) {
                    console.warn('Skipping test: API not available');
                    return;
                }
                throw error;
            }
        }, 20000);
    });
    describe('Error Handling', () => {
        test('should handle invalid API URL', async () => {
            const badTeacher = new ClaudeTeacher_1.ClaudeTeacher({
                apiUrl: 'http://invalid-url-that-does-not-exist.com',
                timeout: 2000
            });
            await expect(badTeacher.classify(mockSceneGraph, 'E.BTN T.LOG')).rejects.toThrow();
        }, 5000);
        test('should handle timeout', async () => {
            const slowTeacher = new ClaudeTeacher_1.ClaudeTeacher({
                timeout: 1 // 1ms timeout - will always timeout
            });
            await expect(slowTeacher.classify(mockSceneGraph, 'E.BTN T.LOG')).rejects.toThrow();
        }, 5000);
    });
    describe('Cost Estimation', () => {
        test('should estimate cost for classification', async () => {
            try {
                const result = await teacher.classify(mockSceneGraph, 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM');
                expect(result.cost).toBeDefined();
                expect(result.cost).toBeGreaterThan(0);
                expect(result.cost).toBeLessThan(0.01); // Should be very cheap (< 1 cent)
                const stats = teacher.getStats();
                expect(stats.totalCost).toBeGreaterThan(0);
                expect(stats.avgCostPerCall).toBeGreaterThan(0);
            }
            catch (error) {
                if (error instanceof Error && (error.message.includes('fetch') || error.message.includes('ECONNREFUSED'))) {
                    console.warn('Skipping test: API not available');
                    return;
                }
                throw error;
            }
        }, 20000);
    });
});
//# sourceMappingURL=ClaudeTeacher.test.js.map