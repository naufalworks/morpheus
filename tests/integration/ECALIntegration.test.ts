/**
 * ECAL Integration Tests
 *
 * Tests Morpheus integration with ECAL for cross-browser automation support.
 *
 * Note: These tests require ECAL to be installed as a peer dependency.
 * Run: npm install ecal (from the ecal project directory)
 */

import { Morpheus } from '../../src/core/Morpheus';

describe('ECAL Integration', () => {
  describe('Without ECAL (backward compatibility)', () => {
    it('should work with direct DOM elements', () => {
      const morpheus = new Morpheus();

      // Create a simple button element
      const button = document.createElement('button');
      button.textContent = 'Login';
      button.className = 'btn btn-primary';
      document.body.appendChild(button);

      // Should work without ECAL context
      expect(morpheus).toBeDefined();
      expect(typeof morpheus.classify).toBe('function');

      document.body.removeChild(button);
    });
  });

  describe('With ECAL (optional)', () => {
    it('should accept ExecutionContext in constructor', () => {
      // Mock ECAL context
      const mockContext = {
        extractData: jest.fn(),
        getEnvironment: jest.fn(),
        measurePerformance: jest.fn()
      };

      const morpheus = new Morpheus({ context: mockContext });

      expect(morpheus).toBeDefined();
    });

    it('should detect ElementReference and use ECAL context', async () => {
      // Mock ECAL context
      const mockSceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4,
          x: 0,
          y: 0
        },
        appearance: {
          backgroundColor: 'rgb(0, 123, 255)',
          color: 'rgb(255, 255, 255)',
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

      const mockContext = {
        extractData: jest.fn().mockResolvedValue(mockSceneGraph),
        getEnvironment: jest.fn(),
        measurePerformance: jest.fn()
      };

      const morpheus = new Morpheus({ context: mockContext });

      // Mock ElementReference
      const elementRef = {
        type: 'selector',
        selector: 'button.login'
      };

      const result = await morpheus.classify(elementRef);

      // Should have called extractData
      expect(mockContext.extractData).toHaveBeenCalledWith(elementRef);

      // Should return classification result
      expect(result).toBeDefined();
      expect(result.label).toBeDefined();
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
      expect(result.source).toMatch(/knowledge-base|claude-teacher/);
      expect(result.cvl).toBeDefined();
      expect(result.latency).toBeGreaterThan(0);
    });

    it('should fall back to DOM mode for Element objects', async () => {
      const mockContext = {
        extractData: jest.fn(),
        getEnvironment: jest.fn(),
        measurePerformance: jest.fn()
      };

      const morpheus = new Morpheus({ context: mockContext });

      // Create a real DOM element
      const button = document.createElement('button');
      button.textContent = 'Login';
      button.className = 'btn btn-primary';
      document.body.appendChild(button);

      const result = await morpheus.classify(button);

      // Should NOT have called extractData (uses SceneGraphGenerator instead)
      expect(mockContext.extractData).not.toHaveBeenCalled();

      // Should still return valid result
      expect(result).toBeDefined();
      expect(result.label).toBeDefined();

      document.body.removeChild(button);
    });

    it('should support batch classification with ElementReferences', async () => {
      const mockSceneGraph = {
        geometry: {
          width: 100,
          height: 40,
          aspectRatio: 2.5,
          borderRadius: 4,
          x: 0,
          y: 0
        },
        appearance: {
          backgroundColor: 'rgb(0, 123, 255)',
          color: 'rgb(255, 255, 255)',
          border: 'none',
          boxShadow: 'none',
          opacity: 1
        },
        content: {
          text: 'Button',
          textLength: 6,
          fontSize: 14,
          fontWeight: '400',
          hasIcon: false
        },
        structure: {
          tagName: 'button',
          classes: ['btn'],
          parent: 'div',
          siblings: 1,
          depth: 2
        },
        behavior: {
          clickable: true,
          hoverable: true,
          focusable: true,
          eventListeners: ['click']
        }
      };

      const mockContext = {
        extractData: jest.fn().mockResolvedValue(mockSceneGraph),
        getEnvironment: jest.fn(),
        measurePerformance: jest.fn()
      };

      const morpheus = new Morpheus({ context: mockContext });

      const elementRefs = [
        { type: 'selector', selector: 'button.login' },
        { type: 'selector', selector: 'button.signup' },
        { type: 'xpath', xpath: '//button[@id="submit"]' }
      ];

      const results = await morpheus.classifyBatch(elementRefs);

      expect(results).toHaveLength(3);
      expect(mockContext.extractData).toHaveBeenCalledTimes(3);

      results.forEach(result => {
        expect(result.label).toBeDefined();
        expect(result.confidence).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('Type detection', () => {
    it('should correctly identify ElementReference by type field', async () => {
      const mockContext = {
        extractData: jest.fn().mockResolvedValue({
          geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4 },
          appearance: { backgroundColor: '', color: '', border: '', boxShadow: '', opacity: 1 },
          content: { text: '', textLength: 0, fontSize: 14, fontWeight: '400', hasIcon: false },
          structure: { tagName: 'button', classes: [], parent: '', siblings: 0, depth: 0 },
          behavior: { clickable: true, hoverable: false, focusable: true, eventListeners: [] }
        }),
        getEnvironment: jest.fn(),
        measurePerformance: jest.fn()
      };

      const morpheus = new Morpheus({ context: mockContext });

      // Object with 'type' field should be treated as ElementReference
      const elementRef = { type: 'selector', selector: 'button' };
      await morpheus.classify(elementRef);

      expect(mockContext.extractData).toHaveBeenCalled();
    });

    it('should treat DOM Element without type field as direct DOM', async () => {
      const mockContext = {
        extractData: jest.fn(),
        getEnvironment: jest.fn(),
        measurePerformance: jest.fn()
      };

      const morpheus = new Morpheus({ context: mockContext });

      const button = document.createElement('button');
      document.body.appendChild(button);

      await morpheus.classify(button);

      // Should NOT call extractData for DOM elements
      expect(mockContext.extractData).not.toHaveBeenCalled();

      document.body.removeChild(button);
    });
  });
});
