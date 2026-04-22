"use strict";
/**
 * Comprehensive CVL Encoder Tests
 * Tests all token categories and edge cases
 */
Object.defineProperty(exports, "__esModule", { value: true });
const CVLEncoder_1 = require("../../src/core/CVLEncoder");
const CVLDecoder_1 = require("../../src/core/CVLDecoder");
describe('CVL Encoder - Comprehensive Tests', () => {
    const encoder = new CVLEncoder_1.CVLEncoder();
    const decoder = new CVLDecoder_1.CVLDecoder();
    describe('Element Type (E.*) Encoding', () => {
        test('should encode button element', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Click', textLength: 5, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens[0]).toBe('E.BTN');
        });
        test('should encode link element', () => {
            const sceneGraph = {
                geometry: { width: 80, height: 30, aspectRatio: 2.67, borderRadius: 0 },
                appearance: { backgroundColor: 'transparent', color: '#0066CC', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Learn More', textLength: 10, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'a', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens[0]).toBe('E.LNK');
        });
        test('should encode input element', () => {
            const sceneGraph = {
                geometry: { width: 200, height: 36, aspectRatio: 5.56, borderRadius: 4 },
                appearance: { backgroundColor: '#FFFFFF', color: '#000000', border: '1px solid #CCC', boxShadow: 'none', opacity: 1 },
                content: { text: '', textLength: 0, fontSize: 14, fontWeight: 'normal', hasIcon: false, placeholder: 'Enter text' },
                structure: { tagName: 'input', classes: [], parent: 'form', siblings: 2, depth: 3 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens[0]).toBe('E.INP');
        });
        test('should encode icon element', () => {
            const sceneGraph = {
                geometry: { width: 24, height: 24, aspectRatio: 1, borderRadius: 0 },
                appearance: { backgroundColor: 'transparent', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: '', textLength: 0, fontSize: 0, fontWeight: 'normal', hasIcon: true, iconType: 'search' },
                structure: { tagName: 'svg', classes: ['icon'], parent: 'button', siblings: 1, depth: 4 },
                behavior: { clickable: false, hoverable: false, focusable: false, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens[0]).toBe('E.ICN');
        });
    });
    describe('Text Content (T.*) Encoding', () => {
        test('should detect login text', () => {
            const texts = ['Log In', 'Sign In', 'Login', 'Anmelden', 'Einloggen'];
            texts.forEach(text => {
                const sceneGraph = {
                    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                    appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                    content: { text, textLength: text.length, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                    structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                    behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
                };
                const cvl = encoder.encode(sceneGraph);
                expect(cvl.tokens).toContain('T.LOG');
            });
        });
        test('should detect signup text', () => {
            const texts = ['Sign Up', 'Register', 'Join', 'Create Account', 'Get Started'];
            texts.forEach(text => {
                const sceneGraph = {
                    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                    appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                    content: { text, textLength: text.length, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                    structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                    behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
                };
                const cvl = encoder.encode(sceneGraph);
                expect(cvl.tokens).toContain('T.SIG');
            });
        });
        test('should detect search text', () => {
            const texts = ['Search', 'Find', 'Suche'];
            texts.forEach(text => {
                const sceneGraph = {
                    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                    appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                    content: { text, textLength: text.length, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                    structure: { tagName: 'input', classes: [], parent: 'form', siblings: 0, depth: 1 },
                    behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
                };
                const cvl = encoder.encode(sceneGraph);
                expect(cvl.tokens).toContain('T.SRC');
            });
        });
        test('should detect claim text', () => {
            const texts = ['Claim Free', 'Get Bonus', 'Earn Rewards', 'Free Gift'];
            texts.forEach(text => {
                const sceneGraph = {
                    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                    appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                    content: { text, textLength: text.length, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                    structure: { tagName: 'a', classes: [], parent: 'div', siblings: 0, depth: 1 },
                    behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
                };
                const cvl = encoder.encode(sceneGraph);
                expect(cvl.tokens).toContain('T.CLM');
            });
        });
    });
    describe('Color (C.*) Encoding', () => {
        test('should detect blue color', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#1E90FF', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('C.BLU');
        });
        test('should detect red color', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#DC143C', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Delete', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('C.RED');
        });
        test('should detect green color', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#32CD32', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Success', textLength: 7, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('C.GRN');
        });
        test('should handle RGB color format', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: 'rgb(30, 144, 255)', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('C.BLU');
        });
    });
    describe('Shape (S.*) Encoding', () => {
        test('should detect rounded shape', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 8 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('S.RND');
        });
        test('should detect square shape', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 2 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('S.SQR');
        });
        test('should detect circular shape', () => {
            const sceneGraph = {
                geometry: { width: 40, height: 40, aspectRatio: 1, borderRadius: 20 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'X', textLength: 1, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('S.CIR');
        });
    });
    describe('Size (Z.*) Encoding', () => {
        test('should detect small size', () => {
            const sceneGraph = {
                geometry: { width: 60, height: 24, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Btn', textLength: 3, fontSize: 12, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('Z.SM');
        });
        test('should detect medium size', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('Z.MD');
        });
        test('should detect large size', () => {
            const sceneGraph = {
                geometry: { width: 200, height: 80, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Large Button', textLength: 12, fontSize: 18, fontWeight: 'bold', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('Z.LG');
        });
    });
    describe('Context (X.*) Encoding', () => {
        test('should detect navigation context', () => {
            const sceneGraph = {
                geometry: { width: 80, height: 40, aspectRatio: 2, borderRadius: 0 },
                appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Home', textLength: 4, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'a', classes: ['nav-link'], parent: 'nav', siblings: 5, depth: 2 },
                behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('X.NAV');
        });
        test('should detect form context', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#1E90FF', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Submit', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'form', siblings: 2, depth: 3 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('X.FRM');
        });
        test('should detect modal context', () => {
            const sceneGraph = {
                geometry: { width: 32, height: 32, aspectRatio: 1, borderRadius: 16 },
                appearance: { backgroundColor: '#DC143C', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: '×', textLength: 1, fontSize: 20, fontWeight: 'bold', hasIcon: false },
                structure: { tagName: 'button', classes: ['modal-close'], parent: 'div', siblings: 1, depth: 4 },
                behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('X.MOD');
        });
    });
    describe('Framework (F.*) Encoding', () => {
        test('should detect Bootstrap', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#007BFF', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: ['btn', 'btn-primary'], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] },
                framework: { name: 'bootstrap', version: '5.0' }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('F.BTR');
        });
        test('should detect Tailwind', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#3B82F6', color: '#FFF', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Button', textLength: 6, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: ['flex', 'items-center', 'px-4', 'py-2'], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] },
                framework: { name: 'tailwind', version: '3.0' }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens).toContain('F.TWD');
        });
    });
    describe('Edge Cases', () => {
        test('should handle empty text', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: '#FFF', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: '', textLength: 0, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'button', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens.length).toBeGreaterThan(0);
            expect(cvl.tokens[0]).toBe('E.BTN');
        });
        test('should handle transparent background', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
                appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
                content: { text: 'Link', textLength: 4, fontSize: 14, fontWeight: 'normal', hasIcon: false },
                structure: { tagName: 'a', classes: [], parent: 'div', siblings: 0, depth: 1 },
                behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [] }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens[0]).toBe('E.LNK');
        });
        test('should respect max tokens limit', () => {
            const sceneGraph = {
                geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 8 },
                appearance: { backgroundColor: '#1E90FF', color: '#FFF', border: '1px solid #000', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', opacity: 1 },
                content: { text: 'Sign Up Free', textLength: 12, fontSize: 16, fontWeight: 'bold', hasIcon: false },
                structure: { tagName: 'button', classes: ['btn', 'btn-primary', 'signup-btn'], parent: 'form', siblings: 3, depth: 4 },
                behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: ['click', 'mouseenter'] },
                framework: { name: 'bootstrap', version: '5.0' }
            };
            const cvl = encoder.encode(sceneGraph);
            expect(cvl.tokens.length).toBeLessThanOrEqual(12); // max_tokens from vocabulary
        });
    });
    describe('CVL Decoder', () => {
        test('should decode CVL to description', () => {
            const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM';
            const description = decoder.decode(cvl);
            expect(description).toContain('Button element');
            expect(description).toContain('Login-related text');
            expect(description).toContain('Blue color');
        });
        test('should decode to structured format', () => {
            const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM';
            const structured = decoder.decodeStructured(cvl);
            expect(structured.element).toBe('Button element');
            expect(structured.text).toBe('Login-related text');
            expect(structured.color).toBe('Blue color (primary actions)');
            expect(structured.shape).toBe('Rounded corners (border-radius > 4px)');
            expect(structured.size).toBe('Medium size (32-64px height)');
            expect(structured.actions).toContain('Clickable element (cursor: pointer)');
            expect(structured.context).toBe('Inside form element');
        });
        test('should decode to natural language sentence', () => {
            const cvl = 'E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM';
            const sentence = decoder.decodeToSentence(cvl);
            expect(sentence).toContain('Button element');
            expect(sentence).toContain('Login');
            expect(sentence).toContain('Blue');
            expect(sentence).toContain('Rounded');
        });
    });
});
// Run tests if executed directly
if (require.main === module) {
    console.log('Run tests with: npm test');
}
//# sourceMappingURL=CVLEncoder.comprehensive.test.js.map