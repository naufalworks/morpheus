/**
 * CVLEncoder Context-Aware Text Encoding Tests
 *
 * Tests the fallback mechanism that uses containerType when keyword matching fails.
 * This fixes the menu misclassification issue (40% of Week 1 validation errors).
 */

import { CVLEncoder } from '../../../src/core/CVLEncoder';
import type { SceneGraph } from '../../../src/types/SceneGraph';

describe('CVLEncoder - Context-Aware Text Encoding', () => {
  let encoder: CVLEncoder;

  beforeEach(() => {
    encoder = new CVLEncoder();
  });

  describe('Navigation Context Fallback', () => {
    it('should use T.NAV for generic links in nav containers', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'a',
          classes: [],
          parent: 'nav',
          siblings: 3,
          depth: 2,
          containerType: 'nav'
        },
        content: {
          text: 'About Us',
          textLength: 8,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 80, height: 40, aspectRatio: 2, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.NAV');
    });

    it('should use T.NAV for generic buttons in nav containers', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'button',
          classes: [],
          parent: 'nav',
          siblings: 3,
          depth: 2,
          containerType: 'nav'
        },
        content: {
          text: 'Top Content',
          textLength: 11,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#f5f5f5', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.NAV');
    });

    it('should prefer keyword match over context fallback', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'a',
          classes: [],
          parent: 'nav',
          siblings: 3,
          depth: 2,
          containerType: 'nav'
        },
        content: {
          text: 'Login',
          textLength: 5,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 60, height: 40, aspectRatio: 1.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.LOG');
      expect(result.raw).not.toContain('T.NAV');
    });
  });

  describe('Header Context Fallback', () => {
    it('should use T.HDR for generic links in header containers', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'a',
          classes: [],
          parent: 'header',
          siblings: 5,
          depth: 2,
          containerType: 'header'
        },
        content: {
          text: 'Contact',
          textLength: 7,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 70, height: 40, aspectRatio: 1.75, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.HDR');
    });

    it('should use T.HDR for generic buttons in header containers', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'button',
          classes: [],
          parent: 'header',
          siblings: 3,
          depth: 2,
          containerType: 'header'
        },
        content: {
          text: 'Products',
          textLength: 8,
          fontSize: 14,
          fontWeight: '600',
          hasIcon: false
        },
        geometry: { width: 120, height: 40, aspectRatio: 3, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.HDR');
    });
  });

  describe('Footer Context Fallback', () => {
    it('should use T.FTR for generic links in footer containers', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'a',
          classes: [],
          parent: 'footer',
          siblings: 10,
          depth: 3,
          containerType: 'footer'
        },
        content: {
          text: 'Privacy Policy',
          textLength: 14,
          fontSize: 12,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 100, height: 30, aspectRatio: 3.33, borderRadius: 0, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#666', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.FTR');
    });

    it('should not use T.FTR for buttons in footer (only links)', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'button',
          classes: [],
          parent: 'footer',
          siblings: 5,
          depth: 3,
          containerType: 'footer'
        },
        content: {
          text: 'Subscribe',
          textLength: 9,
          fontSize: 14,
          fontWeight: '600',
          hasIcon: false
        },
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).not.toContain('T.FTR');
    });
  });

  describe('Form Context Fallback', () => {
    it('should use T.SUB for generic buttons in form containers', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'button',
          classes: [],
          parent: 'form',
          siblings: 3,
          depth: 2,
          containerType: 'form'
        },
        content: {
          text: 'Proceed',
          textLength: 7,
          fontSize: 14,
          fontWeight: '600',
          hasIcon: false
        },
        geometry: { width: 120, height: 40, aspectRatio: 3, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#007bff', color: '#fff', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.SUB');
    });
  });

  describe('No Context Fallback', () => {
    it('should return no text token when no keywords match and no container context', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'a',
          classes: [],
          parent: 'div',
          siblings: 3,
          depth: 2
        },
        content: {
          text: 'Random Link',
          textLength: 11,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).not.toContain('T.NAV');
      expect(result.raw).not.toContain('T.HDR');
      expect(result.raw).not.toContain('T.FTR');
    });

    it('should not apply fallback to non-interactive elements', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'span',
          classes: [],
          parent: 'nav',
          siblings: 3,
          depth: 2,
          containerType: 'nav'
        },
        content: {
          text: 'Label',
          textLength: 5,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 50, height: 20, aspectRatio: 2.5, borderRadius: 0, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: false, hoverable: false, focusable: false, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).not.toContain('T.NAV');
    });
  });

  describe('Real-World Menu Cases', () => {
    it('should handle "us" text in nav container', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'a',
          classes: ['nav-link'],
          parent: 'nav',
          siblings: 5,
          depth: 2,
          containerType: 'nav'
        },
        content: {
          text: 'us',
          textLength: 2,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 30, height: 40, aspectRatio: 0.75, borderRadius: 0, x: 0, y: 0 },
        appearance: { backgroundColor: 'transparent', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.NAV');
      expect(result.raw).toContain('X.NAV');
    });

    it('should handle "top content" text in nav container', () => {
      const sceneGraph: SceneGraph = {
        structure: {
          tagName: 'button',
          classes: ['menu-item'],
          parent: 'nav',
          siblings: 4,
          depth: 2,
          containerType: 'nav'
        },
        content: {
          text: 'top content',
          textLength: 11,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
        appearance: { backgroundColor: '#f5f5f5', color: '#333', border: 'none', boxShadow: 'none', opacity: 1 },
        behavior: { clickable: true, hoverable: true, focusable: true, eventListeners: [], disabled: false }
      };

      const result = encoder.encode(sceneGraph);
      expect(result.raw).toContain('T.NAV');
      expect(result.raw).toContain('X.NAV');
    });
  });
});
