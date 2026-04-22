/**
 * CVLEncoder Backward Compatibility Tests
 *
 * Tests that CVLEncoder works with old scene graph formats
 * that don't have the new Structure fields added in Week 1 Day 4:
 * - parentChain (optional)
 * - containerType (optional)
 * - position (optional)
 *
 * Ensures fallback logic handles missing fields gracefully.
 */

import { CVLEncoder } from '../../../src/core/CVLEncoder';
import type { SceneGraph } from '../../../src/types/SceneGraph';

describe('CVLEncoder Backward Compatibility', () => {
  let encoder: CVLEncoder;

  beforeEach(() => {
    encoder = new CVLEncoder();
  });

  describe('Missing parentChain field', () => {
    it('should handle scene graph without parentChain', () => {
      const sceneGraph: SceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4,
          x: 0,
          y: 0
        },
        appearance: {
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'Login',
          textLength: 5,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['btn', 'btn-primary'],
          parent: 'form',
          siblings: 3,
          depth: 5
          // No parentChain, containerType, position
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: [],
          disabled: false
        }
      };

      const result = encoder.encode(sceneGraph, { domain: 'example.com' });

      // Should still generate valid CVL
      expect(result.raw).toBeTruthy();
      expect(result.tokens.length).toBeGreaterThan(0);

      // Should have element type
      expect(result.raw).toMatch(/E\.(BTN|INP|LNK|ICN|IMG|TXT|DIV|CHK)/);

      // Should detect context from parent field (fallback)
      expect(result.raw).toContain('X.FRM');
    });

    it('should detect footer context from classes when parentChain missing', () => {
      const sceneGraph: SceneGraph = {
        geometry: {
          width: 80,
          height: 30,
          aspectRatio: 2.67,
          borderRadius: 0
        },
        appearance: {
          backgroundColor: 'transparent',
          color: '#666',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'About',
          textLength: 5,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'a',
          classes: ['footer-link', 'text-muted'],
          parent: 'div',
          siblings: 5,
          depth: 8
          // No parentChain - should detect from classes
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: []
        }
      };

      const result = encoder.encode(sceneGraph, { domain: 'example.com' });

      // Should detect X.FTR from classes
      expect(result.raw).toContain('X.FTR');
    });
  });

  describe('Missing containerType field', () => {
    it('should use fallback detection when containerType missing', () => {
      const sceneGraph: SceneGraph = {
        geometry: {
          width: 120,
          height: 45,
          aspectRatio: 2.67,
          borderRadius: 8
        },
        appearance: {
          backgroundColor: '#28a745',
          color: '#fff',
          border: 'none',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          opacity: 1
        },
        content: {
          text: 'Sign Up',
          textLength: 7,
          fontSize: 16,
          fontWeight: '600',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['btn', 'btn-success'],
          parent: 'nav',
          siblings: 2,
          depth: 4
          // No containerType - should detect from parent
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: ['click']
        }
      };

      const result = encoder.encode(sceneGraph, { domain: 'example.com' });

      // Should detect X.NAV from parent field
      expect(result.raw).toContain('X.NAV');
    });

    it('should detect modal from classes when containerType missing', () => {
      const sceneGraph: SceneGraph = {
        geometry: {
          width: 60,
          height: 60,
          aspectRatio: 1,
          borderRadius: 30
        },
        appearance: {
          backgroundColor: '#dc3545',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'X',
          textLength: 1,
          fontSize: 20,
          fontWeight: '700',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['modal-close', 'btn-close'],
          parent: 'div',
          siblings: 0,
          depth: 6
          // No containerType - should detect from classes
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: ['click']
        }
      };

      const result = encoder.encode(sceneGraph, { domain: 'example.com' });

      // Should detect X.MOD from classes
      expect(result.raw).toContain('X.MOD');
    });
  });

  describe('Missing position field', () => {
    it('should work without position field', () => {
      const sceneGraph: SceneGraph = {
        geometry: {
          width: 200,
          height: 50,
          aspectRatio: 4,
          borderRadius: 4
        },
        appearance: {
          backgroundColor: '#fff',
          color: '#333',
          border: '1px solid #ccc',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: '',
          textLength: 0,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false,
          placeholder: 'Search...'
        },
        structure: {
          tagName: 'input',
          classes: ['form-control', 'search-input'],
          parent: 'form',
          siblings: 1,
          depth: 3
          // No position field
        },
        behavior: {
          clickable: true,
          hoverable: false,
          focusable: true,
          eventListeners: ['input', 'focus']
        }
      };

      const result = encoder.encode(sceneGraph, { domain: 'example.com' });

      // Should still work
      expect(result.raw).toBeTruthy();
      expect(result.raw).toContain('E.INP');
      expect(result.raw).toContain('X.FRM');
    });
  });

  describe('Completely old scene graph format', () => {
    it('should handle scene graph from before Week 1 Day 4 changes', () => {
      // Minimal old format - only required fields
      const oldSceneGraph: SceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4
        },
        appearance: {
          backgroundColor: 'transparent',
          color: '#000',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'About',
          textLength: 5,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'a',
          classes: ['link'],
          parent: 'footer',
          siblings: 10,
          depth: 12
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: []
        }
      };

      const result = encoder.encode(oldSceneGraph, { domain: 'example.com' });

      // Should work with old format
      expect(result.raw).toBeTruthy();
      expect(result.tokens.length).toBeGreaterThan(3);

      // Should have basic tokens
      expect(result.raw).toContain('E.LNK');
      expect(result.raw).toContain('A.CLK');
      expect(result.raw).toContain('A.NAV');

      // Should detect footer from parent
      expect(result.raw).toContain('X.FTR');
    });

    it('should handle scene graph without optional geometry fields', () => {
      const oldSceneGraph: SceneGraph = {
        geometry: {
          width: 150,
          height: 50,
          aspectRatio: 3,
          borderRadius: 8
          // No x, y fields
        },
        appearance: {
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'Submit',
          textLength: 6,
          fontSize: 16,
          fontWeight: '500',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['btn'],
          parent: 'form',
          siblings: 2,
          depth: 5
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: ['click']
        }
      };

      const result = encoder.encode(oldSceneGraph, { domain: 'example.com' });

      expect(result.raw).toBeTruthy();
      expect(result.raw).toContain('E.BTN');
      expect(result.raw).toContain('T.SUB');
      expect(result.raw).toContain('A.SUB');
    });

    it('should handle scene graph without optional structure fields', () => {
      const oldSceneGraph: SceneGraph = {
        geometry: {
          width: 32,
          height: 32,
          aspectRatio: 1,
          borderRadius: 16
        },
        appearance: {
          backgroundColor: '#6c757d',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: '',
          textLength: 0,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: true
        },
        structure: {
          tagName: 'button',
          classes: ['icon-btn'],
          parent: 'div',
          siblings: 3,
          depth: 4
          // No role, ariaLabel, id, parentChain, containerType, position
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: ['click']
        }
      };

      const result = encoder.encode(oldSceneGraph, { domain: 'example.com' });

      expect(result.raw).toBeTruthy();
      expect(result.raw).toContain('E.BTN');
      expect(result.raw).toContain('S.CIR');
      // 32px height = Z.MD (32-64px range), not Z.SM (<32px)
      expect(result.raw).toContain('Z.MD');
    });
  });

  describe('Fallback logic verification', () => {
    it('should prioritize new fields over fallback when both present', () => {
      const sceneGraphWithBoth: SceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4
        },
        appearance: {
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'Login',
          textLength: 5,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['btn'],
          parent: 'div', // Says div
          siblings: 3,
          depth: 5,
          containerType: 'form', // But containerType says form
          parentChain: ['html', 'body', 'main', 'form', 'div']
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: []
        }
      };

      const result = encoder.encode(sceneGraphWithBoth, { domain: 'example.com' });

      // Should use containerType (form) not parent (div)
      expect(result.raw).toContain('X.FRM');
    });

    it('should use parentChain when containerType missing', () => {
      const sceneGraph: SceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4
        },
        appearance: {
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'Contact',
          textLength: 7,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'a',
          classes: ['link'],
          parent: 'div',
          siblings: 5,
          depth: 8,
          parentChain: ['html', 'body', 'footer', 'div']
          // No containerType - should use parentChain
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: []
        }
      };

      const result = encoder.encode(sceneGraph, { domain: 'example.com' });

      // Should detect footer from parentChain
      expect(result.raw).toContain('X.FTR');
    });

    it('should fall back to classes/parent when both new fields missing', () => {
      const sceneGraph: SceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4
        },
        appearance: {
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'Menu',
          textLength: 4,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['nav-toggle'],
          parent: 'header',
          siblings: 2,
          depth: 3
          // No containerType or parentChain
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: []
        }
      };

      const result = encoder.encode(sceneGraph, { domain: 'example.com' });

      // Should detect header from parent and nav from classes
      // Priority: header detection comes first in code
      expect(result.raw).toMatch(/X\.(HDR|NAV)/);
    });
  });

  describe('No crashes or errors', () => {
    it('should not crash with minimal scene graph', () => {
      const minimalSceneGraph: SceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 0
        },
        appearance: {
          backgroundColor: 'transparent',
          color: '#000',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: '',
          textLength: 0,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'div',
          classes: [],
          parent: 'div',
          siblings: 0,
          depth: 1
        },
        behavior: {
          clickable: false,
          hoverable: false,
          focusable: false,
          eventListeners: []
        }
      };

      expect(() => {
        const result = encoder.encode(minimalSceneGraph);
        expect(result.raw).toBeTruthy();
      }).not.toThrow();
    });

    it('should handle undefined optional fields gracefully', () => {
      const sceneGraph: any = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4
        },
        appearance: {
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'Click',
          textLength: 5,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['btn'],
          parent: 'div',
          siblings: 1,
          depth: 3,
          // Explicitly undefined
          parentChain: undefined,
          containerType: undefined,
          position: undefined
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: []
        }
      };

      expect(() => {
        const result = encoder.encode(sceneGraph);
        expect(result.raw).toBeTruthy();
      }).not.toThrow();
    });
  });
});
