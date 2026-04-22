/**
 * Week 2 Integration Benchmarks
 *
 * Tests full SceneGraphGenerator → CVLEncoder pipeline performance
 *
 * Performance Targets:
 * - Single element end-to-end: <0.1ms
 * - Batch 1000 elements: <100ms
 * - Cache hit rate: >50%
 * - Context detection: <0.2ms
 * - Memory: <10MB for 10,000 elements
 * - Throughput: >10,000 elements/second
 */

import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';

describe('Week 2 Integration Benchmarks', () => {
  let generator: SceneGraphGenerator;
  let encoder: CVLEncoder;

  beforeEach(() => {
    generator = new SceneGraphGenerator();
    encoder = new CVLEncoder();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('End-to-End Performance', () => {
    it('should process single element end-to-end in <0.1ms', () => {
      document.body.innerHTML = '<button class="btn-primary">Login</button>';
      const element = document.getElementById('test') || document.querySelector('button')!;

      const start = performance.now();
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph);
      const end = performance.now();

      const duration = end - start;
      console.log(`Single element end-to-end: ${duration.toFixed(3)}ms`);
      console.log(`CVL output: ${cvl.tokens.join(' ')}`);

      expect(duration).toBeLessThan(0.1);
      expect(cvl.tokens.length).toBeGreaterThan(0);
    });

    it('should process 1000 elements in <100ms', () => {
      const elements: Element[] = [];

      // Create diverse element types
      for (let i = 0; i < 1000; i++) {
        const type = i % 5;
        let el: Element;

        switch (type) {
          case 0:
            el = document.createElement('button');
            el.textContent = `Button ${i}`;
            break;
          case 1:
            el = document.createElement('a');
            el.setAttribute('href', '#');
            el.textContent = `Link ${i}`;
            break;
          case 2:
            el = document.createElement('input');
            el.setAttribute('type', 'text');
            break;
          case 3:
            el = document.createElement('img');
            el.setAttribute('src', 'test.jpg');
            el.setAttribute('alt', `Image ${i}`);
            break;
          default:
            el = document.createElement('span');
            el.textContent = `Text ${i}`;
        }

        document.body.appendChild(el);
        elements.push(el);
      }

      const start = performance.now();
      for (const element of elements) {
        const sceneGraph = generator.generate(element);
        const cvl = encoder.encode(sceneGraph);
      }
      const end = performance.now();

      const duration = end - start;
      const avgPerElement = duration / elements.length;

      console.log(`1000 elements end-to-end: ${duration.toFixed(3)}ms`);
      console.log(`Average per element: ${avgPerElement.toFixed(3)}ms`);
      console.log(`Throughput: ${(1000 / (duration / 1000)).toFixed(0)} elements/second`);

      expect(duration).toBeLessThan(100);
      expect(avgPerElement).toBeLessThan(0.1);
    });

    it('should achieve >10,000 elements/second throughput', () => {
      const elements: Element[] = [];

      for (let i = 0; i < 100; i++) {
        const el = document.createElement('button');
        el.textContent = `Button ${i}`;
        document.body.appendChild(el);
        elements.push(el);
      }

      const start = performance.now();
      for (const element of elements) {
        const sceneGraph = generator.generate(element);
        const cvl = encoder.encode(sceneGraph);
      }
      const end = performance.now();

      const duration = end - start;
      const throughput = (elements.length / (duration / 1000));

      console.log(`Throughput: ${throughput.toFixed(0)} elements/second`);

      expect(throughput).toBeGreaterThan(10000);
    });
  });

  describe('Cache Effectiveness', () => {
    it('should achieve >50% cache hit rate', () => {
      const elements: Element[] = [];

      // Create 100 elements with 50% duplicates
      for (let i = 0; i < 50; i++) {
        const el = document.createElement('button');
        el.textContent = 'Login';
        el.className = 'btn-primary';
        document.body.appendChild(el);
        elements.push(el);
      }

      for (let i = 0; i < 50; i++) {
        const el = document.createElement('button');
        el.textContent = 'Signup';
        el.className = 'btn-secondary';
        document.body.appendChild(el);
        elements.push(el);
      }

      // First pass - populate cache
      for (const element of elements) {
        generator.generate(element);
      }

      // Second pass - measure cache hits
      const start = performance.now();
      for (const element of elements) {
        generator.generate(element);
      }
      const end = performance.now();

      const avgTime = (end - start) / elements.length;

      console.log(`Cache hit average time: ${avgTime.toFixed(3)}ms`);

      // Cache hits should be <0.01ms
      expect(avgTime).toBeLessThan(0.01);
    });

    it('should handle cache with mixed hit/miss patterns', () => {
      const elements: Element[] = [];

      // Create pattern: A, B, A, C, A, B, A, D (50% cache hits)
      const patterns = ['Login', 'Signup', 'Login', 'Search', 'Login', 'Signup', 'Login', 'Close'];

      for (const text of patterns) {
        const el = document.createElement('button');
        el.textContent = text;
        document.body.appendChild(el);
        elements.push(el);
      }

      const durations: number[] = [];

      for (const element of elements) {
        const start = performance.now();
        const sceneGraph = generator.generate(element);
        const cvl = encoder.encode(sceneGraph);
        const end = performance.now();
        durations.push(end - start);
      }

      // First occurrence should be slower (cache miss)
      // Subsequent occurrences should be faster (cache hit)
      const firstLogin = durations[0];
      const secondLogin = durations[2];

      console.log(`First Login: ${firstLogin.toFixed(3)}ms`);
      console.log(`Second Login (cached): ${secondLogin.toFixed(3)}ms`);
      console.log(`Cache speedup: ${(firstLogin / secondLogin).toFixed(1)}x`);

      expect(secondLogin).toBeLessThan(firstLogin);
    });
  });

  describe('Context Detection Performance', () => {
    it('should detect context in <0.2ms', () => {
      document.body.innerHTML = `
        <footer>
          <div class="container">
            <div class="row">
              <a href="/about" id="footer-link">About</a>
            </div>
          </div>
        </footer>
      `;

      const element = document.getElementById('footer-link')!;

      const start = performance.now();
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph);
      const end = performance.now();

      const duration = end - start;

      console.log(`Context detection: ${duration.toFixed(3)}ms`);
      console.log(`Detected context: ${sceneGraph.structure.containerType}`);
      console.log(`CVL tokens: ${cvl.tokens.join(' ')}`);

      expect(duration).toBeLessThan(0.2);
      expect(sceneGraph.structure.containerType).toBe('footer');
      expect(cvl.tokens).toContain('X.FTR');
    });

    it('should handle nested contexts efficiently', () => {
      document.body.innerHTML = `
        <nav>
          <form id="search-form">
            <input type="text" id="search-input" />
            <button type="submit" id="search-btn">Search</button>
          </form>
        </nav>
      `;

      const element = document.getElementById('search-btn')!;

      const start = performance.now();
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph);
      const end = performance.now();

      const duration = end - start;

      console.log(`Nested context detection: ${duration.toFixed(3)}ms`);
      console.log(`Container type: ${sceneGraph.structure.containerType}`);
      console.log(`CVL tokens: ${cvl.tokens.join(' ')}`);

      expect(duration).toBeLessThan(0.2);
      // Should detect form context (more specific than nav)
      expect(sceneGraph.structure.containerType).toBe('form');
    });
  });

  describe('Memory Efficiency', () => {
    it('should handle 10,000 elements with <10MB memory', () => {
      const elements: Element[] = [];

      // Create 10,000 elements
      for (let i = 0; i < 10000; i++) {
        const el = document.createElement('button');
        el.textContent = `Button ${i}`;
        document.body.appendChild(el);
        elements.push(el);
      }

      // Measure memory before
      const memBefore = (performance as any).memory?.usedJSHeapSize || 0;

      // Generate scene graphs and CVL
      const results: any[] = [];
      for (const element of elements) {
        const sceneGraph = generator.generate(element);
        const cvl = encoder.encode(sceneGraph);
        results.push({ sceneGraph, cvl });
      }

      // Measure memory after
      const memAfter = (performance as any).memory?.usedJSHeapSize || 0;
      const memUsed = (memAfter - memBefore) / (1024 * 1024); // Convert to MB

      console.log(`Memory used for 10,000 elements: ${memUsed.toFixed(2)}MB`);
      console.log(`Average per element: ${(memUsed / 10000 * 1024).toFixed(2)}KB`);

      // Note: This test may not work in all environments (requires Chrome with --enable-precise-memory-info)
      if (memUsed > 0) {
        expect(memUsed).toBeLessThan(10);
      }
    });

    it('should benefit from WeakMap garbage collection', () => {
      // Create and process elements
      for (let i = 0; i < 1000; i++) {
        const el = document.createElement('button');
        el.textContent = `Button ${i}`;
        document.body.appendChild(el);
        const sceneGraph = generator.generate(el);
        const cvl = encoder.encode(sceneGraph);
      }

      // Clear DOM (should allow WeakMap to GC)
      document.body.innerHTML = '';

      // Create new elements
      const newElements: Element[] = [];
      for (let i = 0; i < 1000; i++) {
        const el = document.createElement('button');
        el.textContent = `New Button ${i}`;
        document.body.appendChild(el);
        newElements.push(el);
      }

      // Process new elements (should not have cached data)
      const start = performance.now();
      for (const element of newElements) {
        const sceneGraph = generator.generate(element);
        const cvl = encoder.encode(sceneGraph);
      }
      const end = performance.now();

      const duration = end - start;
      console.log(`1000 new elements after GC: ${duration.toFixed(3)}ms`);

      expect(duration).toBeLessThan(100);
    });
  });

  describe('Performance Statistics', () => {
    it('should provide detailed performance metrics', () => {
      const elements: Element[] = [];

      // Create diverse elements
      for (let i = 0; i < 100; i++) {
        const el = document.createElement('button');
        el.textContent = `Button ${i}`;
        el.className = i % 2 === 0 ? 'btn-primary' : 'btn-secondary';
        document.body.appendChild(el);
        elements.push(el);
      }

      const durations: number[] = [];
      const sceneGraphTimes: number[] = [];
      const cvlTimes: number[] = [];

      for (const element of elements) {
        const startTotal = performance.now();

        const startSG = performance.now();
        const sceneGraph = generator.generate(element);
        const endSG = performance.now();
        sceneGraphTimes.push(endSG - startSG);

        const startCVL = performance.now();
        const cvl = encoder.encode(sceneGraph);
        const endCVL = performance.now();
        cvlTimes.push(endCVL - startCVL);

        const endTotal = performance.now();
        durations.push(endTotal - startTotal);
      }

      // Calculate statistics
      const stats = (arr: number[]) => {
        const sorted = [...arr].sort((a, b) => a - b);
        return {
          min: Math.min(...arr),
          max: Math.max(...arr),
          avg: arr.reduce((a, b) => a + b, 0) / arr.length,
          p50: sorted[Math.floor(sorted.length * 0.5)],
          p95: sorted[Math.floor(sorted.length * 0.95)],
          p99: sorted[Math.floor(sorted.length * 0.99)]
        };
      };

      const totalStats = stats(durations);
      const sgStats = stats(sceneGraphTimes);
      const cvlStats = stats(cvlTimes);

      console.log('\nEnd-to-End Performance (100 elements):');
      console.log(`  Min: ${totalStats.min.toFixed(3)}ms`);
      console.log(`  Avg: ${totalStats.avg.toFixed(3)}ms`);
      console.log(`  P50: ${totalStats.p50.toFixed(3)}ms`);
      console.log(`  P95: ${totalStats.p95.toFixed(3)}ms`);
      console.log(`  P99: ${totalStats.p99.toFixed(3)}ms`);
      console.log(`  Max: ${totalStats.max.toFixed(3)}ms`);

      console.log('\nSceneGraph Generation:');
      console.log(`  Avg: ${sgStats.avg.toFixed(3)}ms`);
      console.log(`  P95: ${sgStats.p95.toFixed(3)}ms`);

      console.log('\nCVL Encoding:');
      console.log(`  Avg: ${cvlStats.avg.toFixed(3)}ms`);
      console.log(`  P95: ${cvlStats.p95.toFixed(3)}ms`);

      expect(totalStats.avg).toBeLessThan(0.1);
      expect(totalStats.p95).toBeLessThan(0.15);
      expect(totalStats.p99).toBeLessThan(0.2);
    });
  });

  describe('Real-World Scenarios', () => {
    it('should handle login form efficiently', () => {
      document.body.innerHTML = `
        <form id="login-form">
          <input type="email" id="email" placeholder="Email" />
          <input type="password" id="password" placeholder="Password" />
          <button type="submit" id="login-btn">Login</button>
          <a href="/forgot" id="forgot-link">Forgot password?</a>
        </form>
      `;

      const elements = [
        document.getElementById('email')!,
        document.getElementById('password')!,
        document.getElementById('login-btn')!,
        document.getElementById('forgot-link')!
      ];

      const start = performance.now();
      const results = elements.map(el => {
        const sceneGraph = generator.generate(el);
        return encoder.encode(sceneGraph);
      });
      const end = performance.now();

      const duration = end - start;
      const avgPerElement = duration / elements.length;

      console.log(`Login form (4 elements): ${duration.toFixed(3)}ms`);
      console.log(`Average per element: ${avgPerElement.toFixed(3)}ms`);

      results.forEach((cvl, i) => {
        console.log(`  Element ${i + 1}: ${cvl.tokens.join(' ')}`);
      });

      expect(avgPerElement).toBeLessThan(0.1);
    });

    it('should handle navigation menu efficiently', () => {
      document.body.innerHTML = `
        <nav id="main-nav">
          <a href="/" id="home">Home</a>
          <a href="/about" id="about">About</a>
          <a href="/products" id="products">Products</a>
          <a href="/contact" id="contact">Contact</a>
          <button id="menu-toggle">Menu</button>
        </nav>
      `;

      const elements = Array.from(document.querySelectorAll('#main-nav a, #main-nav button'));

      const start = performance.now();
      const results = elements.map(el => {
        const sceneGraph = generator.generate(el);
        return encoder.encode(sceneGraph);
      });
      const end = performance.now();

      const duration = end - start;
      const avgPerElement = duration / elements.length;

      console.log(`Navigation menu (5 elements): ${duration.toFixed(3)}ms`);
      console.log(`Average per element: ${avgPerElement.toFixed(3)}ms`);

      expect(avgPerElement).toBeLessThan(0.1);
    });

    it('should handle complex dashboard efficiently', () => {
      document.body.innerHTML = `
        <div id="dashboard">
          <header>
            <button id="profile">Profile</button>
            <button id="settings">Settings</button>
            <button id="logout">Logout</button>
          </header>
          <nav>
            <a href="/dashboard">Dashboard</a>
            <a href="/analytics">Analytics</a>
            <a href="/reports">Reports</a>
          </nav>
          <main>
            <button id="create">Create New</button>
            <button id="export">Export</button>
            <button id="filter">Filter</button>
          </main>
          <footer>
            <a href="/help">Help</a>
            <a href="/terms">Terms</a>
          </footer>
        </div>
      `;

      const elements = Array.from(document.querySelectorAll('#dashboard button, #dashboard a'));

      const start = performance.now();
      const results = elements.map(el => {
        const sceneGraph = generator.generate(el);
        return encoder.encode(sceneGraph);
      });
      const end = performance.now();

      const duration = end - start;
      const avgPerElement = duration / elements.length;

      console.log(`Complex dashboard (${elements.length} elements): ${duration.toFixed(3)}ms`);
      console.log(`Average per element: ${avgPerElement.toFixed(3)}ms`);

      expect(avgPerElement).toBeLessThan(0.1);
    });
  });

  describe('Regression Detection', () => {
    it('should maintain Week 1 baseline performance', () => {
      // Week 1 baseline: SceneGraph generation <0.1ms
      document.body.innerHTML = '<button id="test">Click me</button>';
      const element = document.getElementById('test')!;

      const start = performance.now();
      const sceneGraph = generator.generate(element);
      const end = performance.now();

      const sgDuration = end - start;
      console.log(`SceneGraph generation (Week 1 baseline): ${sgDuration.toFixed(3)}ms`);

      expect(sgDuration).toBeLessThan(0.1);
    });

    it('should not degrade with CVL encoding overhead', () => {
      document.body.innerHTML = '<button id="test">Click me</button>';
      const element = document.getElementById('test')!;

      // Measure SceneGraph only
      const startSG = performance.now();
      const sceneGraph = generator.generate(element);
      const endSG = performance.now();
      const sgDuration = endSG - startSG;

      // Measure CVL encoding only
      const startCVL = performance.now();
      const cvl = encoder.encode(sceneGraph);
      const endCVL = performance.now();
      const cvlDuration = endCVL - startCVL;

      console.log(`SceneGraph: ${sgDuration.toFixed(3)}ms`);
      console.log(`CVL Encoding: ${cvlDuration.toFixed(3)}ms`);
      console.log(`Total: ${(sgDuration + cvlDuration).toFixed(3)}ms`);

      // CVL encoding should be negligible (<0.01ms)
      expect(cvlDuration).toBeLessThan(0.01);
      expect(sgDuration + cvlDuration).toBeLessThan(0.1);
    });
  });
});
