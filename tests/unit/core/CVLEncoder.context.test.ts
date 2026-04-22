/**
 * CVLEncoder Context and Text Token Tests
 *
 * Tests for improved X.* (context) and T.* (text) token detection
 */

import { CVLEncoder } from '../../../src/core/CVLEncoder';
import type { SceneGraph } from '../../../src/types/SceneGraph';

describe('CVLEncoder - Context Token Detection (X.*)', () => {
  let encoder: CVLEncoder;

  beforeEach(() => {
    encoder = new CVLEncoder();
  });

  describe('X.FTR - Footer Detection', () => {
    test('should detect footer via parent tag', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Privacy Policy', textLength: 14, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'footer', siblings: 5, depth: 10 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.FTR');
    });

    test('should detect footer via class name', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Terms', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: ['footer-link'], parent: 'div', siblings: 5, depth: 10 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.FTR');
    });

    test('should detect footer via id', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Contact', textLength: 7, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'div', siblings: 5, depth: 10, id: 'footer-contact' },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.FTR');
    });

    test('should detect footer via context URL', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'About', textLength: 5, fontSize: 14, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'div', siblings: 5, depth: 10 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph, { url: 'https://example.com#footer' });
      expect(result.tokens).toContain('X.FTR');
    });
  });

  describe('X.HDR - Header Detection', () => {
    test('should detect header via parent tag', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Sign Up', textLength: 7, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.HDR');
    });

    test('should detect header via class name', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: ['header-link'], parent: 'div', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.HDR');
    });

    test('should detect header via masthead class', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Home', textLength: 4, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: ['masthead-nav'], parent: 'div', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.HDR');
    });
  });

  describe('X.NAV - Navigation Detection', () => {
    test('should detect navigation via parent tag', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 80, height: 40, aspectRatio: 2, borderRadius: 0, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Products', textLength: 8, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'nav', siblings: 4, depth: 6 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.NAV');
    });

    test('should detect navigation via role attribute', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 80, height: 40, aspectRatio: 2, borderRadius: 0, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Services', textLength: 8, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'div', siblings: 4, depth: 6, role: 'navigation' },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.NAV');
    });

    test('should detect navigation via menu class', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 80, height: 40, aspectRatio: 2, borderRadius: 0, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'About', textLength: 5, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: ['menu-item'], parent: 'div', siblings: 4, depth: 6 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.NAV');
    });
  });

  describe('X.FRM - Form Detection', () => {
    test('should detect form via parent tag', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 200, height: 48, aspectRatio: 4.17, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Submit', textLength: 6, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'button', classes: [], parent: 'form', siblings: 2, depth: 8 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.FRM');
    });

    test('should detect form via class name', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 200, height: 48, aspectRatio: 4.17, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#28a745', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Send', textLength: 4, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'button', classes: ['form-submit'], parent: 'div', siblings: 2, depth: 8 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.FRM');
    });
  });

  describe('X.MOD - Modal Detection', () => {
    test('should detect modal via class name', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 32, height: 32, aspectRatio: 1, borderRadius: 16, x: 0, y: 0 },
        appearance: { backgroundColor: '#dc3545', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'X', textLength: 1, fontSize: 18, fontWeight: '700', hasIcon: false },
        structure: { tagName: 'button', classes: ['modal-close'], parent: 'div', siblings: 1, depth: 12 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.MOD');
    });

    test('should detect modal via dialog role', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#6c757d', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Cancel', textLength: 6, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'button', classes: [], parent: 'div', siblings: 2, depth: 12, role: 'dialog' },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('X.MOD');
    });
  });
});

describe('CVLEncoder - Text Token Detection (T.*)', () => {
  let encoder: CVLEncoder;

  beforeEach(() => {
    encoder = new CVLEncoder();
  });

  describe('T.LOG - Login Detection', () => {
    test('should detect "log in" (two words)', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: '1px solid #ccc', boxShadow: 'none', opacity: 1 },
        content: { text: 'Log In', textLength: 6, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.LOG');
    });

    test('should detect "login" (one word)', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: '1px solid #ccc', boxShadow: 'none', opacity: 1 },
        content: { text: 'Login', textLength: 5, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.LOG');
    });

    test('should detect "sign in"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: '1px solid #ccc', boxShadow: 'none', opacity: 1 },
        content: { text: 'Sign In', textLength: 7, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.LOG');
    });

    test('should detect "signin"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: '1px solid #ccc', boxShadow: 'none', opacity: 1 },
        content: { text: 'SignIn', textLength: 6, fontSize: 16, fontWeight: '400', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.LOG');
    });
  });

  describe('T.SIG - Signup Detection', () => {
    test('should detect "sign up" (two words)', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 120, height: 44, aspectRatio: 2.73, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Sign Up', textLength: 7, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.SIG');
    });

    test('should detect "signup"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 120, height: 44, aspectRatio: 2.73, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Signup', textLength: 6, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.SIG');
    });

    test('should detect "join"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 120, height: 44, aspectRatio: 2.73, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Join', textLength: 4, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.SIG');
    });

    test('should detect "register"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 120, height: 44, aspectRatio: 2.73, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Register', textLength: 8, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'header', siblings: 3, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.SIG');
    });

    test('should detect "get started"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 140, height: 48, aspectRatio: 2.92, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Get Started', textLength: 11, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'button', classes: [], parent: 'div', siblings: 1, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.SIG');
    });

    test('should detect "join now"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 120, height: 44, aspectRatio: 2.73, borderRadius: 8, x: 0, y: 0 },
        appearance: { backgroundColor: '#28a745', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Join Now', textLength: 8, fontSize: 16, fontWeight: '600', hasIcon: false },
        structure: { tagName: 'a', classes: [], parent: 'div', siblings: 2, depth: 6 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.SIG');
    });
  });

  describe('T.SRC - Search Detection', () => {
    test('should detect "search"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 200, height: 40, aspectRatio: 5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#fff', color: '#000', border: '1px solid #ccc', boxShadow: 'none', opacity: 1 },
        content: { text: 'Search', textLength: 6, fontSize: 14, fontWeight: '400', hasIcon: false, placeholder: 'Search...' },
        structure: { tagName: 'input', classes: [], parent: 'form', siblings: 1, depth: 7 },
        behavior: { clickable: false, hoverable: false, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.SRC');
    });
  });

  describe('T.MNU - Menu Detection', () => {
    test('should detect "menu"', () => {
      const sceneGraph: SceneGraph = {
        geometry: { width: 40, height: 40, aspectRatio: 1, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#000', border: 'none', boxShadow: 'none', opacity: 1 },
        content: { text: 'Menu', textLength: 4, fontSize: 16, fontWeight: '400', hasIcon: true, iconType: 'menu' },
        structure: { tagName: 'button', classes: [], parent: 'header', siblings: 2, depth: 5 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.tokens).toContain('T.MNU');
    });
  });
});
