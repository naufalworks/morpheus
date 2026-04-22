/**
 * SceneGraph → CVL Integration Tests
 * Tests the integration between SceneGraphGenerator and CVLEncoder
 */

import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';
import {
  setupDOM,
  cleanupDOM,
  createTestElement,
  createFooterElement,
  createHeaderElement,
  createNavElement,
  createFormElement,
  createModalElement,
  verifyTokenQuality
} from '../helpers/integration-test-utils';

describe('SceneGraph → CVL Integration', () => {
  let generator: SceneGraphGenerator;
  let encoder: CVLEncoder;

  beforeEach(() => {
    generator = new SceneGraphGenerator();
    encoder = new CVLEncoder();
    setupDOM();
  });

  afterEach(() => {
    cleanupDOM();
    generator.clearCache();
  });

  describe('Context Token Generation', () => {
    it('should generate X.FTR for footer elements', () => {
      const footer = createFooterElement();
      const button = footer.querySelector('button')!;

      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('X.FTR');
      expect(cvl.raw).toMatch(/X\.FTR/);
      expect(sceneGraph.structure.containerType).toBe('footer');
    });

    it('should generate X.HDR for header elements', () => {
      const header = createHeaderElement();
      const button = header.querySelector('button')!;

      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('X.HDR');
      expect(sceneGraph.structure.containerType).toBe('header');
    });

    it('should generate X.NAV for navigation elements', () => {
      const nav = createNavElement();
      const link = nav.querySelector('a')!;

      const sceneGraph = generator.generate(link);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('X.NAV');
      expect(sceneGraph.structure.containerType).toBe('nav');
    });

    it('should generate X.FRM for form elements', () => {
      const form = createFormElement();
      const button = form.querySelector('button')!;

      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('X.FRM');
      expect(sceneGraph.structure.containerType).toBe('form');
    });

    it('should generate X.MOD for modal elements', () => {
      const modal = createModalElement();
      const button = modal.querySelector('button')!;

      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('X.MOD');
      expect(sceneGraph.structure.containerType).toBe('modal');
    });

    it('should detect context from parent chain', () => {
      // Create nested structure: footer > div > div > button
      const footer = createTestElement({
        tag: 'footer',
        children: [
          {
            tag: 'div',
            children: [
              {
                tag: 'div',
                children: [
                  { tag: 'button', text: 'Contact' }
                ]
              }
            ]
          }
        ]
      });

      const button = footer.querySelector('button')!;
      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('X.FTR');
      expect(sceneGraph.structure.parentChain).toContain('footer');
    });

    it('should infer context from element content when parent missing', () => {
      // Login button without form parent
      const button = createTestElement({
        tag: 'button',
        text: 'Log In',
        classes: ['login-btn']
      });

      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      // Should infer X.FRM from "login" text
      expect(cvl.tokens).toContain('X.FRM');
    });
  });

  describe('Token Quality', () => {
    it('should generate 4-6 tokens per element on average', () => {
      const elements = [
        createTestElement({ tag: 'button', text: 'Login', classes: ['btn-primary'] }),
        createTestElement({ tag: 'a', text: 'Sign Up', href: '/signup' }),
        createTestElement({ tag: 'input', type: 'text', placeholder: 'Search' }),
        createTestElement({ tag: 'button', text: 'Submit', classes: ['submit-btn'] }),
        createTestElement({ tag: 'div', text: 'Close', classes: ['close-icon'] })
      ];

      const tokenCounts = elements.map(el => {
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);
        return cvl.tokens.length;
      });

      const avgTokens = tokenCounts.reduce((a, b) => a + b, 0) / tokenCounts.length;

      expect(avgTokens).toBeGreaterThanOrEqual(4);
      expect(avgTokens).toBeLessThanOrEqual(6);
    });

    it('should always include E.* token', () => {
      const elements = [
        createTestElement({ tag: 'button', text: 'Click' }),
        createTestElement({ tag: 'a', text: 'Link' }),
        createTestElement({ tag: 'input', type: 'text' }),
        createTestElement({ tag: 'div', text: 'Text' })
      ];

      elements.forEach(el => {
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);

        const hasElementToken = cvl.tokens.some(t => t.startsWith('E.'));
        expect(hasElementToken).toBe(true);
      });
    });

    it('should include T.* token for text elements', () => {
      const textElements = [
        { tag: 'button', text: 'Login', expectedToken: 'T.LOG' },
        { tag: 'button', text: 'Sign Up', expectedToken: 'T.SIG' },
        { tag: 'button', text: 'Search', expectedToken: 'T.SRC' },
        { tag: 'button', text: 'Submit', expectedToken: 'T.SUB' }
      ];

      textElements.forEach(({ tag, text, expectedToken }) => {
        const el = createTestElement({ tag, text });
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);

        expect(cvl.tokens).toContain(expectedToken);
      });
    });

    it('should include A.CLK for clickable elements', () => {
      const clickableElements = [
        createTestElement({ tag: 'button', text: 'Click' }),
        createTestElement({ tag: 'a', text: 'Link', href: '/' })
      ];

      clickableElements.forEach(el => {
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);

        expect(cvl.tokens).toContain('A.CLK');
      });
    });

    it('should verify token quality with helper', () => {
      const element = createTestElement({
        tag: 'button',
        text: 'Login',
        classes: ['btn-primary']
      });

      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph);

      const quality = verifyTokenQuality(cvl);

      expect(quality.valid).toBe(true);
      expect(quality.issues).toHaveLength(0);
    });
  });

  describe('Token Ordering', () => {
    it('should order tokens correctly (E, T, C, S, Z, A, X, F)', () => {
      const element = createTestElement({
        tag: 'button',
        text: 'Login',
        classes: ['btn-primary']
      });

      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph);

      // Extract token categories
      const categories = cvl.tokens.map(t => t.split('.')[0]);

      // Define expected order
      const expectedOrder = ['E', 'T', 'C', 'S', 'Z', 'A', 'X', 'F'];

      // Verify order is maintained
      let lastIndex = -1;
      categories.forEach(category => {
        const currentIndex = expectedOrder.indexOf(category);
        expect(currentIndex).toBeGreaterThanOrEqual(lastIndex);
        lastIndex = currentIndex;
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty elements', () => {
      const el = createTestElement({ tag: 'div', text: '' });
      const sceneGraph = generator.generate(el);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(cvl.tokens).toContain('E.DIV');
    });

    it('should handle deeply nested elements', () => {
      let parent = createTestElement({ tag: 'div' });
      let current = parent;

      // Create 10 levels of nesting
      for (let i = 0; i < 10; i++) {
        const child = document.createElement('div');
        current.appendChild(child);
        current = child;
      }

      const button = document.createElement('button');
      button.textContent = 'Click';
      current.appendChild(button);

      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(sceneGraph.structure.depth).toBeGreaterThanOrEqual(10);
    });

    it('should handle elements with multiple classes', () => {
      const el = createTestElement({
        tag: 'button',
        text: 'Login',
        classes: ['btn', 'btn-primary', 'btn-lg', 'login-btn', 'auth-button']
      });

      const sceneGraph = generator.generate(el);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(sceneGraph.structure.classes.length).toBe(5);
    });

    it('should handle elements with no parent context', () => {
      const el = document.createElement('button');
      el.textContent = 'Click';
      // Don't append to document

      const sceneGraph = generator.generate(el);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens.length).toBeGreaterThan(0);
      expect(cvl.tokens).toContain('E.BTN');
    });

    it('should handle elements with conflicting signals', () => {
      // Button with both login and signup text
      const el = createTestElement({
        tag: 'button',
        text: 'Login or Sign Up',
        classes: ['auth-btn']
      });

      const sceneGraph = generator.generate(el);
      const cvl = encoder.encode(sceneGraph);

      // Should pick first match (login)
      expect(cvl.tokens).toContain('T.LOG');
    });
  });

  describe('Cache Effectiveness', () => {
    it('should cache scene graphs for repeated elements', () => {
      const element = createTestElement({ tag: 'button', text: 'Click' });

      // First call (cache miss)
      const sg1 = generator.generate(element);

      // Second call (cache hit)
      const sg2 = generator.generate(element);

      // Should return same object
      expect(sg1).toBe(sg2);
    });

    it('should clear cache when requested', () => {
      const element = createTestElement({ tag: 'button', text: 'Click' });

      const sg1 = generator.generate(element);
      generator.clearCache();
      const sg2 = generator.generate(element);

      // Should be different objects after cache clear
      expect(sg1).not.toBe(sg2);
    });
  });

  describe('Real-World Scenarios', () => {
    it('should handle login form', () => {
      const form = createFormElement([
        { tag: 'input', type: 'text', placeholder: 'Username', id: 'username' },
        { tag: 'input', type: 'password', placeholder: 'Password', id: 'password' },
        { tag: 'button', text: 'Log In', type: 'submit', classes: ['btn-primary'] }
      ]);

      const button = form.querySelector('button')!;
      const sceneGraph = generator.generate(button);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('E.BTN');
      expect(cvl.tokens).toContain('T.LOG');
      expect(cvl.tokens).toContain('A.CLK');
      expect(cvl.tokens).toContain('X.FRM');
    });

    it('should handle cookie consent modal', () => {
      const modal = createModalElement([
        { tag: 'p', text: 'We use cookies to improve your experience.' },
        { tag: 'button', text: 'Accept', classes: ['accept-btn'] },
        { tag: 'button', text: 'Reject', classes: ['reject-btn'] }
      ]);

      const acceptBtn = modal.querySelectorAll('button')[0];
      const sceneGraph = generator.generate(acceptBtn);
      const cvl = encoder.encode(sceneGraph);

      expect(cvl.tokens).toContain('E.BTN');
      expect(cvl.tokens).toContain('T.ACC');
      expect(cvl.tokens).toContain('X.MOD');
    });

    it('should handle navigation menu', () => {
      const nav = createNavElement([
        { tag: 'a', text: 'Home', href: '/' },
        { tag: 'a', text: 'About', href: '/about' },
        { tag: 'a', text: 'Contact', href: '/contact' }
      ]);

      const links = nav.querySelectorAll('a');
      links.forEach(link => {
        const sceneGraph = generator.generate(link);
        const cvl = encoder.encode(sceneGraph);

        expect(cvl.tokens).toContain('E.LNK');
        expect(cvl.tokens).toContain('A.CLK');
        expect(cvl.tokens).toContain('X.NAV');
      });
    });

    it('should handle footer links', () => {
      const footer = createFooterElement([
        { tag: 'a', text: 'Privacy Policy', href: '/privacy' },
        { tag: 'a', text: 'Terms of Service', href: '/terms' },
        { tag: 'a', text: 'Contact', href: '/contact' }
      ]);

      const links = footer.querySelectorAll('a');
      links.forEach(link => {
        const sceneGraph = generator.generate(link);
        const cvl = encoder.encode(sceneGraph);

        expect(cvl.tokens).toContain('E.LNK');
        expect(cvl.tokens).toContain('X.FTR');
      });
    });
  });
});
