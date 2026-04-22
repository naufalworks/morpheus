"use strict";
/**
 * KnowledgeBase Tests
 * Tests pattern storage, retrieval, fuzzy matching, and indexing
 */
Object.defineProperty(exports, "__esModule", { value: true });
const KnowledgeBase_1 = require("../../src/learning/KnowledgeBase");
const fs_1 = require("fs");
const path_1 = require("path");
describe('KnowledgeBase', () => {
    let kb;
    const testStoragePath = (0, path_1.join)(__dirname, '../../data/test_patterns.json');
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
        // Clean up test storage
        if ((0, fs_1.existsSync)(testStoragePath)) {
            (0, fs_1.unlinkSync)(testStoragePath);
        }
        kb = new KnowledgeBase_1.KnowledgeBase(testStoragePath);
    });
    afterEach(() => {
        // Clean up test storage
        if ((0, fs_1.existsSync)(testStoragePath)) {
            (0, fs_1.unlinkSync)(testStoragePath);
        }
    });
    describe('Basic Functionality', () => {
        test('should be instantiable', () => {
            expect(kb).toBeDefined();
            expect(kb).toBeInstanceOf(KnowledgeBase_1.KnowledgeBase);
        });
        test('should start with empty patterns', () => {
            const stats = kb.getStats();
            expect(stats.totalPatterns).toBe(0);
        });
        test('should have required methods', () => {
            expect(typeof kb.learn).toBe('function');
            expect(typeof kb.findMatches).toBe('function');
            expect(typeof kb.addPattern).toBe('function');
            expect(typeof kb.getStats).toBe('function');
            expect(typeof kb.persist).toBe('function');
        });
    });
    describe('Pattern Learning', () => {
        test('should learn new pattern', () => {
            const pattern = kb.learn('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM', 'login_button', 0.95, mockSceneGraph, { domain: 'example.com', url: 'https://example.com/login' });
            expect(pattern).toBeDefined();
            expect(pattern.cvl).toBe('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM');
            expect(pattern.label).toBe('login_button');
            expect(pattern.confidence).toBe(0.95);
            expect(pattern.domain).toBe('example.com');
            expect(pattern.framework).toBe('react');
            expect(pattern.usageCount).toBe(0);
            expect(pattern.learnedFrom).toBe('claude');
        });
        test('should generate unique pattern IDs', () => {
            const pattern1 = kb.learn('E.BTN T.LOG', 'button1', 0.9, mockSceneGraph);
            const pattern2 = kb.learn('E.BTN T.SUB', 'button2', 0.9, mockSceneGraph);
            expect(pattern1.id).not.toBe(pattern2.id);
        });
        test('should persist patterns to storage', async () => {
            kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
            // Flush pending writes
            await kb.flush();
            expect((0, fs_1.existsSync)(testStoragePath)).toBe(true);
            // Load in new instance
            const kb2 = new KnowledgeBase_1.KnowledgeBase(testStoragePath);
            const stats = kb2.getStats();
            expect(stats.totalPatterns).toBe(1);
        });
    });
    describe('Exact CVL Matching', () => {
        beforeEach(() => {
            kb.learn('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK', 'login_button', 0.95, mockSceneGraph);
            kb.learn('E.BTN T.SUB C.GRN S.RND Z.MD A.CLK', 'submit_button', 0.90, mockSceneGraph);
            kb.learn('E.LNK T.FGT C.GRY S.NON Z.SM A.CLK', 'forgot_link', 0.85, mockSceneGraph);
        });
        test('should find exact CVL match', () => {
            const matches = kb.findMatches('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].matchType).toBe('exact');
            expect(matches[0].similarity).toBe(1.0);
            expect(matches[0].distance).toBe(0);
            expect(matches[0].pattern.label).toBe('login_button');
        });
        test('should return empty array for no match', () => {
            const matches = kb.findMatches('E.DIV T.XXX C.XXX');
            expect(matches).toEqual([]);
        });
        test('should handle multiple exact matches', () => {
            // Add duplicate CVL with different label
            kb.learn('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK', 'primary_button', 0.92, mockSceneGraph);
            const matches = kb.findMatches('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK');
            const exactMatches = matches.filter(m => m.matchType === 'exact');
            expect(exactMatches.length).toBe(2);
            expect(matches.every(m => m.matchType === 'exact' || m.matchType === 'fuzzy')).toBe(true);
        });
    });
    describe('Fuzzy CVL Matching', () => {
        beforeEach(() => {
            kb.learn('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK', 'login_button', 0.95, mockSceneGraph);
        });
        test('should find fuzzy match with edit distance 1', () => {
            // Remove one token: Z.MD
            const matches = kb.findMatches('E.BTN T.LOG C.BLU S.RND A.CLK');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].matchType).toBe('fuzzy');
            expect(matches[0].distance).toBeLessThanOrEqual(3);
            expect(matches[0].similarity).toBeGreaterThan(0.8);
        });
        test('should find fuzzy match with edit distance 2', () => {
            // Change two tokens: C.BLU -> C.GRN, Z.MD -> Z.LG
            const matches = kb.findMatches('E.BTN T.LOG C.GRN S.RND Z.LG A.CLK');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].distance).toBeLessThanOrEqual(3);
        });
        test('should not match with edit distance > 3', () => {
            // Completely different CVL
            const matches = kb.findMatches('E.LNK T.XXX C.XXX S.XXX Z.XXX');
            expect(matches.length).toBe(0);
        });
        test('should sort by similarity descending', () => {
            kb.learn('E.BTN T.SUB C.BLU S.RND Z.MD A.CLK', 'submit_button', 0.90, mockSceneGraph);
            kb.learn('E.BTN T.CAN C.RED S.RND Z.MD A.CLK', 'cancel_button', 0.85, mockSceneGraph);
            const matches = kb.findMatches('E.BTN T.LOG C.BLU S.RND Z.SM A.CLK');
            expect(matches.length).toBeGreaterThan(1);
            for (let i = 1; i < matches.length; i++) {
                expect(matches[i - 1].similarity).toBeGreaterThanOrEqual(matches[i].similarity);
            }
        });
    });
    describe('Domain-Specific Boosting', () => {
        beforeEach(() => {
            kb.learn('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK', 'login_button', 0.95, mockSceneGraph, { domain: 'example.com' });
            kb.learn('E.BTN T.LOG C.GRN S.RND Z.MD A.CLK', 'login_button_alt', 0.90, mockSceneGraph, { domain: 'other.com' });
        });
        test('should boost domain-specific patterns', () => {
            const matches = kb.findMatches('E.BTN T.LOG C.RED S.SQR Z.LG A.HOV', { domain: 'example.com' });
            expect(matches.length).toBeGreaterThan(0);
            // Domain match should be included even with higher edit distance
            const domainMatch = matches.find(m => m.pattern.domain === 'example.com' && m.matchType === 'domain');
            expect(domainMatch).toBeDefined();
        });
        test('should not boost non-matching domains', () => {
            const matches = kb.findMatches('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK', { domain: 'unrelated.com' });
            // Should still find exact match, but no domain boost
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].matchType).toBe('exact');
        });
    });
    describe('Framework-Specific Boosting', () => {
        beforeEach(() => {
            const reactSceneGraph = { ...mockSceneGraph, framework: { name: 'react', component: 'Button' } };
            const vueSceneGraph = { ...mockSceneGraph, framework: { name: 'vue', component: 'VButton' } };
            kb.learn('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK', 'react_button', 0.95, reactSceneGraph);
            kb.learn('E.BTN T.LOG C.GRN S.RND Z.MD A.CLK', 'vue_button', 0.90, vueSceneGraph);
        });
        test('should boost framework-specific patterns', () => {
            const matches = kb.findMatches('E.BTN T.LOG C.RED S.SQR Z.LG A.HOV', { framework: 'react' });
            expect(matches.length).toBeGreaterThan(0);
            const frameworkMatch = matches.find(m => m.pattern.framework === 'react' && m.matchType === 'framework');
            expect(frameworkMatch).toBeDefined();
        });
    });
    describe('Search Options', () => {
        beforeEach(() => {
            kb.learn('E.BTN T.LOG', 'button1', 0.95, mockSceneGraph);
            kb.learn('E.BTN T.SUB', 'button2', 0.85, mockSceneGraph);
            kb.learn('E.BTN T.CAN', 'button3', 0.75, mockSceneGraph);
        });
        test('should filter by minConfidence', () => {
            const options = { minConfidence: 0.90 };
            const matches = kb.findMatches('E.BTN T.LOG', undefined, options);
            expect(matches.length).toBeGreaterThan(0);
            expect(matches.every(m => m.pattern.confidence >= 0.90)).toBe(true);
        });
        test('should limit results with maxResults', () => {
            const options = { maxResults: 2 };
            const matches = kb.findMatches('E.BTN T.XXX', undefined, options);
            expect(matches.length).toBeLessThanOrEqual(2);
        });
        test('should exclude unvalidated patterns', () => {
            // Add an unvalidated pattern directly with a unique CVL
            const unvalidatedPattern = {
                id: 'unvalidated_1',
                cvl: 'E.LNK T.HOM C.BLU S.NON Z.SM A.CLK',
                label: 'home_link',
                confidence: 0.80,
                sceneGraph: mockSceneGraph,
                domain: 'unknown',
                framework: 'react',
                learnedFrom: 'claude',
                timestamp: Date.now(),
                usageCount: 0,
                metadata: {
                    validated: false
                }
            };
            kb.addPattern(unvalidatedPattern);
            const options = { includeUnvalidated: false };
            const matches = kb.findMatches('E.LNK T.HOM C.BLU S.NON Z.SM A.CLK', undefined, options);
            expect(matches.length).toBe(0);
        });
    });
    describe('Usage Tracking', () => {
        test('should increment usage count', () => {
            const pattern = kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
            expect(pattern.usageCount).toBe(0);
            kb.incrementUsage(pattern.id);
            const patterns = kb.getAllPatterns();
            const updated = patterns.find(p => p.id === pattern.id);
            expect(updated?.usageCount).toBe(1);
        });
        test('should persist usage count', async () => {
            const pattern = kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
            kb.incrementUsage(pattern.id);
            // Flush pending writes
            await kb.flush();
            // Load in new instance
            const kb2 = new KnowledgeBase_1.KnowledgeBase(testStoragePath);
            const patterns = kb2.getAllPatterns();
            const loaded = patterns.find(p => p.id === pattern.id);
            expect(loaded?.usageCount).toBe(1);
        });
    });
    describe('Statistics', () => {
        beforeEach(() => {
            kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph, { domain: 'example.com' });
            kb.learn('E.BTN T.SUB', 'submit_button', 0.90, mockSceneGraph, { domain: 'example.com' });
            kb.learn('E.LNK T.FGT', 'forgot_link', 0.85, mockSceneGraph, { domain: 'other.com' });
        });
        test('should calculate total patterns', () => {
            const stats = kb.getStats();
            expect(stats.totalPatterns).toBe(3);
        });
        test('should group by label', () => {
            const stats = kb.getStats();
            expect(stats.patternsByLabel['login_button']).toBe(1);
            expect(stats.patternsByLabel['submit_button']).toBe(1);
            expect(stats.patternsByLabel['forgot_link']).toBe(1);
        });
        test('should group by domain', () => {
            const stats = kb.getStats();
            expect(stats.patternsByDomain['example.com']).toBe(2);
            expect(stats.patternsByDomain['other.com']).toBe(1);
        });
        test('should group by framework', () => {
            const stats = kb.getStats();
            expect(stats.patternsByFramework['react']).toBe(3);
        });
        test('should calculate average usage count', () => {
            const patterns = kb.getAllPatterns();
            kb.incrementUsage(patterns[0].id);
            kb.incrementUsage(patterns[0].id);
            kb.incrementUsage(patterns[1].id);
            const stats = kb.getStats();
            expect(stats.avgUsageCount).toBe(1); // (2 + 1 + 0) / 3 = 1
        });
    });
    describe('Import/Export', () => {
        test('should export patterns', () => {
            kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
            kb.learn('E.BTN T.SUB', 'submit_button', 0.90, mockSceneGraph);
            const exported = kb.export();
            expect(exported.length).toBe(2);
            expect(exported[0].label).toBe('login_button');
            expect(exported[1].label).toBe('submit_button');
        });
        test('should import patterns', () => {
            const patterns = [
                {
                    id: 'pattern_1',
                    cvl: 'E.BTN T.LOG',
                    label: 'login_button',
                    confidence: 0.95,
                    sceneGraph: mockSceneGraph,
                    domain: 'example.com',
                    framework: 'react',
                    learnedFrom: 'bootstrap',
                    timestamp: Date.now(),
                    usageCount: 5,
                    metadata: { validated: true }
                }
            ];
            kb.import(patterns);
            const stats = kb.getStats();
            expect(stats.totalPatterns).toBe(1);
            const matches = kb.findMatches('E.BTN T.LOG');
            expect(matches.length).toBe(1);
            expect(matches[0].pattern.usageCount).toBe(5);
        });
    });
    describe('Pattern Retrieval', () => {
        beforeEach(() => {
            kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
            kb.learn('E.BTN T.SUB', 'submit_button', 0.90, mockSceneGraph);
            kb.learn('E.LNK T.FGT', 'forgot_link', 0.85, mockSceneGraph);
        });
        test('should get patterns by label', () => {
            const patterns = kb.getPatternsByLabel('login_button');
            expect(patterns.length).toBe(1);
            expect(patterns[0].label).toBe('login_button');
        });
        test('should return empty array for unknown label', () => {
            const patterns = kb.getPatternsByLabel('unknown_label');
            expect(patterns).toEqual([]);
        });
        test('should get all patterns', () => {
            const patterns = kb.getAllPatterns();
            expect(patterns.length).toBe(3);
        });
    });
    describe('Clear', () => {
        test('should clear all patterns', () => {
            kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
            kb.learn('E.BTN T.SUB', 'submit_button', 0.90, mockSceneGraph);
            expect(kb.getStats().totalPatterns).toBe(2);
            kb.clear();
            expect(kb.getStats().totalPatterns).toBe(0);
            expect(kb.getAllPatterns()).toEqual([]);
        });
        test('should persist cleared state', () => {
            kb.learn('E.BTN T.LOG', 'login_button', 0.95, mockSceneGraph);
            kb.clear();
            // Load in new instance
            const kb2 = new KnowledgeBase_1.KnowledgeBase(testStoragePath);
            expect(kb2.getStats().totalPatterns).toBe(0);
        });
    });
});
//# sourceMappingURL=KnowledgeBase.test.js.map