/**
 * Unit tests for SceneGraphGenerator context detection
 * Tests the new DOM tree traversal and container detection features
 */

import { SceneGraphGenerator } from '../../../src/core/SceneGraphGenerator';

describe('SceneGraphGenerator - Context Detection', () => {
  let generator: SceneGraphGenerator;

  beforeEach(() => {
    generator = new SceneGraphGenerator();
  });

  describe('walkUpDOMTree', () => {
    it('should extract parent chain up to 10 levels', () => {
      // Create nested DOM structure
      const html = `
        <body>
          <div class="wrapper">
            <footer>
              <div class="footer-content">
                <ul class="footer-links">
                  <li><a href="/about" id="test-link">About</a></li>
                </ul>
              </div>
            </footer>
          </div>
        </body>
      `;

      document.body.innerHTML = html;
      const element = document.getElementById('test-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.parentChain).toBeDefined();
      expect(sceneGraph.structure.parentChain).toContain('footer');
      expect(sceneGraph.structure.parentChain).toContain('body');
      expect(sceneGraph.structure.parentChain?.length).toBeGreaterThan(0);
    });

    it('should stop at maxLevels', () => {
      // Create deep nesting (15 levels)
      let html = '<body>';
      for (let i = 0; i < 15; i++) {
        html += `<div class="level-${i}">`;
      }
      html += '<a id="deep-link">Link</a>';
      for (let i = 0; i < 15; i++) {
        html += '</div>';
      }
      html += '</body>';

      document.body.innerHTML = html;
      const element = document.getElementById('deep-link')!;
      const sceneGraph = generator.generate(element);

      // Should stop at 10 levels
      expect(sceneGraph.structure.parentChain?.length).toBeLessThanOrEqual(10);
    });
  });

  describe('detectContainerType', () => {
    it('should detect footer container', () => {
      document.body.innerHTML = `
        <footer>
          <a href="/about" id="footer-link">About</a>
        </footer>
      `;

      const element = document.getElementById('footer-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('footer');
    });

    it('should detect header container', () => {
      document.body.innerHTML = `
        <header>
          <a href="/" id="logo">Home</a>
        </header>
      `;

      const element = document.getElementById('logo')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('header');
    });

    it('should detect nav container', () => {
      document.body.innerHTML = `
        <nav>
          <a href="/products" id="nav-link">Products</a>
        </nav>
      `;

      const element = document.getElementById('nav-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('nav');
    });

    it('should detect form container', () => {
      document.body.innerHTML = `
        <form>
          <input type="text" id="username" />
        </form>
      `;

      const element = document.getElementById('username')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('form');
    });

    it('should detect modal container', () => {
      document.body.innerHTML = `
        <div role="dialog">
          <button id="close-btn">Close</button>
        </div>
      `;

      const element = document.getElementById('close-btn')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('modal');
    });

    it('should detect footer from parent chain', () => {
      document.body.innerHTML = `
        <footer>
          <div class="container">
            <div class="row">
              <a href="/about" id="nested-link">About</a>
            </div>
          </div>
        </footer>
      `;

      const element = document.getElementById('nested-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('footer');
    });

    it('should detect footer from class names', () => {
      document.body.innerHTML = `
        <div class="site-footer">
          <a href="/about" id="footer-link">About</a>
        </div>
      `;

      const element = document.getElementById('footer-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('footer');
    });

    it('should detect header from class names', () => {
      document.body.innerHTML = `
        <div class="site-header">
          <a href="/" id="logo">Home</a>
        </div>
      `;

      const element = document.getElementById('logo')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('header');
    });

    it('should detect nav from class names', () => {
      document.body.innerHTML = `
        <div class="main-menu">
          <a href="/products" id="menu-link">Products</a>
        </div>
      `;

      const element = document.getElementById('menu-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('nav');
    });

    it('should detect nav from role attribute', () => {
      document.body.innerHTML = `
        <div role="navigation">
          <a href="/products" id="nav-link">Products</a>
        </div>
      `;

      const element = document.getElementById('nav-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('nav');
    });
  });

  describe('detectPosition', () => {
    it('should detect top position', () => {
      document.body.innerHTML = `
        <div id="top-element" style="position: absolute; top: 10px;">Top</div>
      `;

      const element = document.getElementById('top-element')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.position?.vertical).toBe('top');
    });

    it('should detect z-index', () => {
      document.body.innerHTML = `
        <div id="modal" style="z-index: 1000;">Modal</div>
      `;

      const element = document.getElementById('modal')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.position?.zIndex).toBe(1000);
    });

    it('should not set zIndex if 0', () => {
      document.body.innerHTML = `
        <div id="normal">Normal</div>
      `;

      const element = document.getElementById('normal')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.position?.zIndex).toBeUndefined();
    });
  });

  describe('Integration with CVLEncoder', () => {
    it('should enable X.FTR token detection', () => {
      document.body.innerHTML = `
        <footer>
          <a href="/about" id="footer-link">About</a>
        </footer>
      `;

      const element = document.getElementById('footer-link')!;
      const sceneGraph = generator.generate(element);

      // Verify containerType is set
      expect(sceneGraph.structure.containerType).toBe('footer');

      // Verify parentChain includes footer
      expect(sceneGraph.structure.parentChain).toContain('footer');
    });

    it('should enable X.HDR token detection', () => {
      document.body.innerHTML = `
        <header>
          <a href="/" id="logo">Home</a>
        </header>
      `;

      const element = document.getElementById('logo')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('header');
      expect(sceneGraph.structure.parentChain).toContain('header');
    });

    it('should enable X.NAV token detection', () => {
      document.body.innerHTML = `
        <nav>
          <a href="/products" id="nav-link">Products</a>
        </nav>
      `;

      const element = document.getElementById('nav-link')!;
      const sceneGraph = generator.generate(element);

      expect(sceneGraph.structure.containerType).toBe('nav');
      expect(sceneGraph.structure.parentChain).toContain('nav');
    });
  });
});
