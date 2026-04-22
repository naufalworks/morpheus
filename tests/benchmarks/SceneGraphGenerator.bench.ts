import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';

describe('SceneGraphGenerator Performance Benchmarks', () => {
  let generator: SceneGraphGenerator;

  beforeEach(() => {
    generator = new SceneGraphGenerator();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('should generate scene graph in <0.1ms', () => {
    document.body.innerHTML = '<button id="test">Click me</button>';
    const element = document.getElementById('test')!;

    const start = performance.now();
    generator.generate(element);
    const end = performance.now();

    const duration = end - start;
    console.log(`Single element: ${duration.toFixed(3)}ms`);
    expect(duration).toBeLessThan(0.1);
  });

  it('should handle 1000 elements in <100ms', () => {
    const elements: Element[] = [];
    for (let i = 0; i < 1000; i++) {
      const el = document.createElement('button');
      el.textContent = `Button ${i}`;
      document.body.appendChild(el);
      elements.push(el);
    }

    const start = performance.now();
    generator.generateBatch(elements);
    const end = performance.now();

    const duration = end - start;
    console.log(`1000 elements: ${duration.toFixed(3)}ms`);
    expect(duration).toBeLessThan(100);
  });

  it('should benefit from caching on repeated elements', () => {
    document.body.innerHTML = '<button id="test">Click me</button>';
    const element = document.getElementById('test')!;

    // First call (cache miss)
    const start1 = performance.now();
    generator.generate(element);
    const end1 = performance.now();
    const firstCall = end1 - start1;

    // Second call (cache hit)
    const start2 = performance.now();
    generator.generate(element);
    const end2 = performance.now();
    const secondCall = end2 - start2;

    console.log(`First call: ${firstCall.toFixed(3)}ms, Second call: ${secondCall.toFixed(3)}ms`);
    expect(secondCall).toBeLessThan(firstCall);
  });

  it('should handle context detection efficiently', () => {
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
    const end = performance.now();

    const duration = end - start;
    console.log(`Context detection: ${duration.toFixed(3)}ms`);
    expect(duration).toBeLessThan(0.2); // Allow slightly more time for context detection
    expect(sceneGraph.structure.containerType).toBe('footer');
  });

  it('should handle deep DOM nesting efficiently', () => {
    let html = '<div>';
    for (let i = 0; i < 20; i++) {
      html += '<div>';
    }
    html += '<button id="deep-button">Click</button>';
    for (let i = 0; i < 20; i++) {
      html += '</div>';
    }
    html += '</div>';

    document.body.innerHTML = html;
    const element = document.getElementById('deep-button')!;

    const start = performance.now();
    const sceneGraph = generator.generate(element);
    const end = performance.now();

    const duration = end - start;
    console.log(`Deep nesting (20 levels): ${duration.toFixed(3)}ms`);
    expect(duration).toBeLessThan(0.2);
    expect(sceneGraph.structure.depth).toBe(21);
  });

  it('should handle complex forms efficiently', () => {
    document.body.innerHTML = `
      <form id="complex-form">
        <input type="text" name="username" />
        <input type="email" name="email" />
        <input type="password" name="password" />
        <select name="country">
          <option>USA</option>
          <option>UK</option>
        </select>
        <textarea name="bio"></textarea>
        <button type="submit" id="submit-btn">Submit</button>
      </form>
    `;

    const element = document.getElementById('submit-btn')!;

    const start = performance.now();
    const sceneGraph = generator.generate(element);
    const end = performance.now();

    const duration = end - start;
    console.log(`Complex form context: ${duration.toFixed(3)}ms`);
    expect(duration).toBeLessThan(0.2);
    expect(sceneGraph.structure.containerType).toBe('form');
  });

  it('should measure memory efficiency with WeakMap cache', () => {
    const elements: Element[] = [];

    // Create 1000 elements
    for (let i = 0; i < 1000; i++) {
      const el = document.createElement('button');
      el.textContent = `Button ${i}`;
      document.body.appendChild(el);
      elements.push(el);
    }

    // Generate scene graphs (should cache)
    elements.forEach(el => generator.generate(el));

    // Remove elements from DOM (WeakMap should allow GC)
    elements.forEach(el => el.remove());

    // Create new elements with same structure
    const newElements: Element[] = [];
    for (let i = 0; i < 1000; i++) {
      const el = document.createElement('button');
      el.textContent = `New Button ${i}`;
      document.body.appendChild(el);
      newElements.push(el);
    }

    const start = performance.now();
    newElements.forEach(el => generator.generate(el));
    const end = performance.now();

    const duration = end - start;
    console.log(`1000 new elements after GC: ${duration.toFixed(3)}ms`);
    expect(duration).toBeLessThan(100);
  });

  it('should handle mixed element types efficiently', () => {
    document.body.innerHTML = `
      <nav>
        <a href="/">Home</a>
        <button>Menu</button>
      </nav>
      <main>
        <form>
          <input type="text" />
          <button type="submit">Submit</button>
        </form>
        <div>
          <img src="test.jpg" alt="Test" />
          <span>Caption</span>
        </div>
      </main>
      <footer>
        <a href="/about">About</a>
      </footer>
    `;

    const elements = Array.from(document.querySelectorAll('a, button, input, img, span'));

    const start = performance.now();
    generator.generateBatch(elements);
    const end = performance.now();

    const duration = end - start;
    const avgPerElement = duration / elements.length;
    console.log(`Mixed types (${elements.length} elements): ${duration.toFixed(3)}ms (${avgPerElement.toFixed(3)}ms avg)`);
    expect(avgPerElement).toBeLessThan(0.1);
  });

  it('should handle cache invalidation correctly', () => {
    document.body.innerHTML = '<button id="test">Original</button>';
    const element = document.getElementById('test')!;

    // First generation
    const graph1 = generator.generate(element);

    // Modify element
    element.textContent = 'Modified';
    element.className = 'btn-primary';

    // Second generation (should detect change)
    const start = performance.now();
    const graph2 = generator.generate(element);
    const end = performance.now();

    const duration = end - start;
    console.log(`Cache invalidation: ${duration.toFixed(3)}ms`);
    expect(duration).toBeLessThan(0.1);
    expect(graph2.content.text).toBe('Modified');
    expect(graph1.content.text).toBe('Original');
  });

  it('should provide performance statistics', () => {
    const elements: Element[] = [];
    for (let i = 0; i < 100; i++) {
      const el = document.createElement('button');
      el.textContent = `Button ${i}`;
      document.body.appendChild(el);
      elements.push(el);
    }

    const durations: number[] = [];

    elements.forEach(el => {
      const start = performance.now();
      generator.generate(el);
      const end = performance.now();
      durations.push(end - start);
    });

    const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
    const min = Math.min(...durations);
    const max = Math.max(...durations);
    const p95 = durations.sort((a, b) => a - b)[Math.floor(durations.length * 0.95)];

    console.log(`Performance stats (100 elements):`);
    console.log(`  Min: ${min.toFixed(3)}ms`);
    console.log(`  Avg: ${avg.toFixed(3)}ms`);
    console.log(`  Max: ${max.toFixed(3)}ms`);
    console.log(`  P95: ${p95.toFixed(3)}ms`);

    expect(avg).toBeLessThan(0.1);
    expect(p95).toBeLessThan(0.15);
  });
});
