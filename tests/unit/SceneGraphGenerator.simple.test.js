"use strict";
/**
 * SceneGraphGenerator Tests (Simplified)
 * Tests scene graph extraction logic without full DOM
 */
Object.defineProperty(exports, "__esModule", { value: true });
const SceneGraphGenerator_1 = require("../../src/core/SceneGraphGenerator");
describe('SceneGraphGenerator - Unit Tests', () => {
    let generator;
    beforeEach(() => {
        generator = new SceneGraphGenerator_1.SceneGraphGenerator();
    });
    describe('Basic Functionality', () => {
        test('should be instantiable', () => {
            expect(generator).toBeDefined();
            expect(generator).toBeInstanceOf(SceneGraphGenerator_1.SceneGraphGenerator);
        });
        test('should have generate method', () => {
            expect(typeof generator.generate).toBe('function');
        });
        test('should have generateBatch method', () => {
            expect(typeof generator.generateBatch).toBe('function');
        });
    });
    describe('Mock Element Tests', () => {
        test('should handle mock button element', () => {
            // Create a mock element with minimal required properties
            const mockElement = {
                tagName: 'BUTTON',
                classList: ['btn', 'btn-primary'],
                textContent: 'Click Me',
                parentElement: { tagName: 'DIV', children: { length: 3 } },
                children: [],
                attributes: [],
                id: 'submit-btn',
                getBoundingClientRect: () => ({
                    width: 100,
                    height: 40,
                    x: 10,
                    y: 20,
                    top: 20,
                    left: 10,
                    bottom: 60,
                    right: 110
                }),
                getAttribute: (name) => {
                    if (name === 'role')
                        return 'button';
                    if (name === 'aria-label')
                        return 'Submit';
                    return null;
                },
                hasAttribute: (name) => false,
                querySelector: () => null,
                childNodes: [{ nodeType: 3, textContent: 'Click Me' }]
            };
            // Mock window.getComputedStyle
            global.window = {
                getComputedStyle: () => ({
                    backgroundColor: 'rgb(30, 144, 255)',
                    color: 'rgb(255, 255, 255)',
                    border: 'none',
                    boxShadow: 'none',
                    opacity: '1',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    backgroundImage: 'none'
                })
            };
            const sceneGraph = generator.generate(mockElement);
            expect(sceneGraph).toBeDefined();
            expect(sceneGraph.geometry).toBeDefined();
            expect(sceneGraph.appearance).toBeDefined();
            expect(sceneGraph.content).toBeDefined();
            expect(sceneGraph.structure).toBeDefined();
            expect(sceneGraph.behavior).toBeDefined();
        });
        test('should extract geometry correctly', () => {
            const mockElement = {
                tagName: 'DIV',
                classList: [],
                textContent: '',
                parentElement: null,
                children: [],
                attributes: [],
                childNodes: [],
                getBoundingClientRect: () => ({
                    width: 200,
                    height: 100,
                    x: 0,
                    y: 0,
                    top: 0,
                    left: 0,
                    bottom: 100,
                    right: 200
                }),
                getAttribute: () => null,
                hasAttribute: () => false,
                querySelector: () => null
            };
            global.window = {
                getComputedStyle: () => ({
                    backgroundColor: 'transparent',
                    color: 'black',
                    border: 'none',
                    boxShadow: 'none',
                    opacity: '1',
                    borderRadius: '0px',
                    fontSize: '16px',
                    fontWeight: 'normal',
                    cursor: 'default',
                    transition: 'none',
                    backgroundImage: 'none'
                })
            };
            const sceneGraph = generator.generate(mockElement);
            expect(sceneGraph.geometry.width).toBe(200);
            expect(sceneGraph.geometry.height).toBe(100);
            expect(sceneGraph.geometry.aspectRatio).toBe(2);
            expect(sceneGraph.geometry.borderRadius).toBe(0);
        });
        test('should extract structure correctly', () => {
            const mockElement = {
                tagName: 'BUTTON',
                classList: ['btn', 'btn-primary', 'large'],
                textContent: 'Submit',
                parentElement: { tagName: 'FORM', children: { length: 5 } },
                children: [],
                attributes: [
                    { name: 'role', value: 'button' },
                    { name: 'aria-label', value: 'Submit form' }
                ],
                id: 'submit-button',
                childNodes: [],
                getBoundingClientRect: () => ({ width: 100, height: 40, x: 0, y: 0, top: 0, left: 0, bottom: 40, right: 100 }),
                getAttribute: (name) => {
                    if (name === 'role')
                        return 'button';
                    if (name === 'aria-label')
                        return 'Submit form';
                    return null;
                },
                hasAttribute: () => false,
                querySelector: () => null
            };
            global.window = {
                getComputedStyle: () => ({
                    backgroundColor: 'blue',
                    color: 'white',
                    border: 'none',
                    boxShadow: 'none',
                    opacity: '1',
                    borderRadius: '4px',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    transition: 'none',
                    backgroundImage: 'none'
                })
            };
            const sceneGraph = generator.generate(mockElement);
            expect(sceneGraph.structure.tagName).toBe('button');
            expect(sceneGraph.structure.classes).toContain('btn');
            expect(sceneGraph.structure.classes).toContain('btn-primary');
            expect(sceneGraph.structure.classes).toContain('large');
            expect(sceneGraph.structure.role).toBe('button');
            expect(sceneGraph.structure.ariaLabel).toBe('Submit form');
            expect(sceneGraph.structure.parent).toBe('form');
            expect(sceneGraph.structure.id).toBe('submit-button');
        });
        test('should detect clickable behavior', () => {
            const mockElement = {
                tagName: 'BUTTON',
                classList: [],
                textContent: 'Click',
                parentElement: null,
                children: [],
                attributes: [],
                childNodes: [],
                tabIndex: 0,
                getBoundingClientRect: () => ({ width: 80, height: 32, x: 0, y: 0, top: 0, left: 0, bottom: 32, right: 80 }),
                getAttribute: () => null,
                hasAttribute: () => false,
                querySelector: () => null
            };
            global.window = {
                getComputedStyle: () => ({
                    backgroundColor: 'gray',
                    color: 'white',
                    border: 'none',
                    boxShadow: 'none',
                    opacity: '1',
                    borderRadius: '4px',
                    fontSize: '14px',
                    fontWeight: 'normal',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                    backgroundImage: 'none'
                })
            };
            const sceneGraph = generator.generate(mockElement);
            expect(sceneGraph.behavior.clickable).toBe(true);
            expect(sceneGraph.behavior.focusable).toBe(true);
        });
    });
    describe('Batch Processing', () => {
        test('should process multiple elements', () => {
            const mockElements = [
                {
                    tagName: 'BUTTON',
                    classList: [],
                    textContent: 'Button 1',
                    parentElement: null,
                    children: [],
                    attributes: [],
                    childNodes: [],
                    getBoundingClientRect: () => ({ width: 100, height: 40, x: 0, y: 0, top: 0, left: 0, bottom: 40, right: 100 }),
                    getAttribute: () => null,
                    hasAttribute: () => false,
                    querySelector: () => null
                },
                {
                    tagName: 'A',
                    classList: [],
                    textContent: 'Link 1',
                    parentElement: null,
                    children: [],
                    attributes: [],
                    childNodes: [],
                    getBoundingClientRect: () => ({ width: 80, height: 20, x: 0, y: 0, top: 0, left: 0, bottom: 20, right: 80 }),
                    getAttribute: () => null,
                    hasAttribute: () => false,
                    querySelector: () => null
                }
            ];
            global.window = {
                getComputedStyle: () => ({
                    backgroundColor: 'transparent',
                    color: 'black',
                    border: 'none',
                    boxShadow: 'none',
                    opacity: '1',
                    borderRadius: '0px',
                    fontSize: '14px',
                    fontWeight: 'normal',
                    cursor: 'default',
                    transition: 'none',
                    backgroundImage: 'none'
                })
            };
            const sceneGraphs = generator.generateBatch(mockElements);
            expect(sceneGraphs).toHaveLength(2);
            expect(sceneGraphs[0].structure.tagName).toBe('button');
            expect(sceneGraphs[1].structure.tagName).toBe('a');
        });
    });
});
//# sourceMappingURL=SceneGraphGenerator.simple.test.js.map