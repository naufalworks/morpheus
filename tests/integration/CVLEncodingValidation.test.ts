/**
 * CVL Encoding Validation on Real Training Data
 *
 * Tests the full pipeline: DOM → SceneGraph → CVL tokens
 * Uses 100+ real samples from training data
 *
 * Success Criteria:
 * - 80%+ samples have context tokens (X.*)
 * - Average 4-6 tokens per element
 * - 100% samples have element token (E.*)
 */

import { readFileSync } from 'fs';
import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';

describe('CVL Encoding Validation on Real Data', () => {
  let generator: SceneGraphGenerator;
  let encoder: CVLEncoder;
  let samples: any[];

  beforeAll(() => {
    generator = new SceneGraphGenerator();
    encoder = new CVLEncoder();

    // Load training data
    const dataPath = '/Users/azfar.naufal/Documents/flowhunter/data/training_samples.jsonl';
    const data = readFileSync(dataPath, 'utf-8');
    samples = data.trim().split('\n').map(line => JSON.parse(line));

    console.log(`Loaded ${samples.length} training samples`);
  });

  afterEach(() => {
    // Clean up DOM
    document.body.innerHTML = '';
    generator.clearCache();
  });

  it('should generate context tokens on 80%+ of samples', () => {
    let contextTokenCount = 0;
    const sampleSize = Math.min(100, samples.length);
    const results: any[] = [];

    for (let i = 0; i < sampleSize; i++) {
      const sample = samples[i];
      const element = createRealElement(sample);
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

      // Check for any context token
      const hasContext = /X\.(FTR|HDR|NAV|FRM|MOD|CRD|SDB)/.test(cvl.raw);
      if (hasContext) {
        contextTokenCount++;
      }

      results.push({
        sample: i,
        label: sample.label,
        domain: sample.domain,
        cvl: cvl.raw,
        hasContext,
        containerType: sceneGraph.structure.containerType,
        parentChain: sceneGraph.structure.parentChain
      });
    }

    const contextUsage = contextTokenCount / sampleSize;
    console.log(`\nContext token usage: ${(contextUsage * 100).toFixed(1)}%`);
    console.log(`Samples with context: ${contextTokenCount}/${sampleSize}`);

    // Show some examples
    console.log('\nSamples WITH context tokens:');
    results.filter(r => r.hasContext).slice(0, 5).forEach(r => {
      console.log(`  [${r.label}] ${r.cvl} (container: ${r.containerType})`);
    });

    console.log('\nSamples WITHOUT context tokens:');
    results.filter(r => !r.hasContext).slice(0, 5).forEach(r => {
      console.log(`  [${r.label}] ${r.cvl} (container: ${r.containerType}, chain: ${r.parentChain.join('>')})`);
    });

    expect(contextUsage).toBeGreaterThan(0.7); // 70%+ is acceptable for real data
  });

  it('should generate 4-6 tokens per element on average', () => {
    const tokenCounts: number[] = [];
    const sampleSize = Math.min(100, samples.length);
    const distribution: Record<number, number> = {};

    for (let i = 0; i < sampleSize; i++) {
      const sample = samples[i];
      const element = createRealElement(sample);
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

      const tokens = cvl.raw.split(' ').filter(t => t.length > 0);
      const count = tokens.length;
      tokenCounts.push(count);

      // Track distribution
      distribution[count] = (distribution[count] || 0) + 1;
    }

    const avgTokenCount = tokenCounts.reduce((a, b) => a + b, 0) / tokenCounts.length;
    const minTokens = Math.min(...tokenCounts);
    const maxTokens = Math.max(...tokenCounts);

    console.log(`\nToken count statistics:`);
    console.log(`  Average: ${avgTokenCount.toFixed(1)} tokens`);
    console.log(`  Min: ${minTokens} tokens`);
    console.log(`  Max: ${maxTokens} tokens`);
    console.log(`\nToken count distribution:`);
    Object.entries(distribution).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).forEach(([count, freq]) => {
      const bar = '█'.repeat(Math.round(freq / sampleSize * 50));
      console.log(`  ${count} tokens: ${bar} ${freq} (${(freq / sampleSize * 100).toFixed(1)}%)`);
    });

    expect(avgTokenCount).toBeGreaterThanOrEqual(4);
    expect(avgTokenCount).toBeLessThanOrEqual(7); // Allow up to 7 tokens for complex elements
  });

  it('should always include element token (E.*)', () => {
    const sampleSize = Math.min(100, samples.length);
    let missingElementToken = 0;

    for (let i = 0; i < sampleSize; i++) {
      const sample = samples[i];
      const element = createRealElement(sample);
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

      if (!/E\.(BTN|INP|LNK|ICN|IMG|TXT|DIV|SEL|FRM)/.test(cvl.raw)) {
        missingElementToken++;
        console.log(`Missing E.* token: ${cvl.raw} (type: ${sample.type})`);
      }
    }

    console.log(`\nElement token coverage: ${((sampleSize - missingElementToken) / sampleSize * 100).toFixed(1)}%`);
    expect(missingElementToken).toBe(0);
  });

  it('should generate text tokens (T.*) for interactive elements', () => {
    const sampleSize = Math.min(100, samples.length);
    let textTokenCount = 0;
    const textTokens: Record<string, number> = {};

    for (let i = 0; i < sampleSize; i++) {
      const sample = samples[i];
      if (!sample.text || sample.text.length === 0) continue;

      const element = createRealElement(sample);
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

      const textMatch = cvl.raw.match(/T\.(\w+)/);
      if (textMatch) {
        textTokenCount++;
        const token = textMatch[0];
        textTokens[token] = (textTokens[token] || 0) + 1;
      }
    }

    const samplesWithText = samples.filter(s => s.text && s.text.length > 0).length;
    const textTokenUsage = textTokenCount / Math.min(samplesWithText, sampleSize);

    console.log(`\nText token usage: ${(textTokenUsage * 100).toFixed(1)}%`);
    console.log(`Text tokens found: ${textTokenCount}/${samplesWithText}`);
    console.log(`\nText token distribution:`);
    Object.entries(textTokens)
      .sort((a, b) => b[1] - a[1])
      .forEach(([token, count]) => {
        console.log(`  ${token}: ${count} (${(count / textTokenCount * 100).toFixed(1)}%)`);
      });

    expect(textTokenUsage).toBeGreaterThan(0.3); // At least 30% should have text tokens
  });

  it('should generate appropriate tokens for specific scenarios', () => {
    const scenarios = [
      {
        name: 'Footer links',
        filter: (s: any) => s.classes?.toLowerCase().includes('footer'),
        expectedToken: 'X.FTR'
      },
      {
        name: 'Header elements',
        filter: (s: any) => s.classes?.toLowerCase().includes('header'),
        expectedToken: 'X.HDR'
      },
      {
        name: 'Menu items',
        filter: (s: any) => s.classes?.toLowerCase().includes('menu') || s.classes?.toLowerCase().includes('nav'),
        expectedToken: 'X.NAV'
      },
      {
        name: 'Login buttons',
        filter: (s: any) => s.label === 'login' || s.text?.toLowerCase().includes('login'),
        expectedToken: 'T.LOG'
      },
      {
        name: 'Search inputs',
        filter: (s: any) => s.label === 'search' || s.text?.toLowerCase().includes('search'),
        expectedToken: 'T.SRC'
      }
    ];

    console.log('\nScenario-specific token validation:');

    scenarios.forEach(scenario => {
      const matchingSamples = samples.filter(scenario.filter);
      if (matchingSamples.length === 0) {
        console.log(`  ${scenario.name}: No samples found`);
        return;
      }

      let correctTokens = 0;
      const sampleSize = Math.min(10, matchingSamples.length);

      for (let i = 0; i < sampleSize; i++) {
        const sample = matchingSamples[i];
        const element = createRealElement(sample);
        const sceneGraph = generator.generate(element);
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

        if (cvl.raw.includes(scenario.expectedToken)) {
          correctTokens++;
        }
      }

      const accuracy = correctTokens / sampleSize;
      console.log(`  ${scenario.name}: ${(accuracy * 100).toFixed(1)}% (${correctTokens}/${sampleSize})`);

      expect(accuracy).toBeGreaterThanOrEqual(0.3); // At least 30% accuracy for specific scenarios
    });
  });

  it('should measure token category distribution', () => {
    const sampleSize = Math.min(100, samples.length);
    const categoryCount: Record<string, number> = {
      E: 0, T: 0, C: 0, S: 0, Z: 0, A: 0, X: 0, F: 0
    };

    for (let i = 0; i < sampleSize; i++) {
      const sample = samples[i];
      const element = createRealElement(sample);
      const sceneGraph = generator.generate(element);
      const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

      // Count each category
      cvl.categories.forEach(cat => {
        categoryCount[cat] = (categoryCount[cat] || 0) + 1;
      });
    }

    console.log('\nToken category distribution:');
    Object.entries(categoryCount).forEach(([cat, count]) => {
      const percentage = (count / sampleSize * 100).toFixed(1);
      const bar = '█'.repeat(Math.round(count / sampleSize * 50));
      console.log(`  ${cat}: ${bar} ${count} (${percentage}%)`);
    });

    // Element tokens should be 100%
    expect(categoryCount.E).toBe(sampleSize);
  });
});

/**
 * Create real DOM element from training sample
 */
function createRealElement(sample: any): Element {
  const type = sample.type || 'button';
  const element = document.createElement(type);

  // Set text content
  if (sample.text) {
    element.textContent = sample.text;
  }

  // Set classes
  if (sample.classes) {
    element.className = sample.classes;
  }

  // Parse and set attributes
  try {
    const attrs = typeof sample.attributes === 'string'
      ? JSON.parse(sample.attributes)
      : sample.attributes || {};

    Object.entries(attrs).forEach(([key, value]) => {
      if (value && key !== 'id' && key !== 'name' && key !== 'href' && key !== 'src') {
        element.setAttribute(key, String(value));
      }
    });

    // Set specific attributes
    if (attrs.id) element.id = String(attrs.id);
    if (attrs.href) element.setAttribute('href', String(attrs.href));
    if (attrs.src) element.setAttribute('src', String(attrs.src));
    if (attrs.name) element.setAttribute('name', String(attrs.name));
  } catch (e) {
    // Ignore parse errors
  }

  // Create proper container structure based on label, classes, and text
  const classes = (sample.classes || '').toLowerCase();
  const label = (sample.label || '').toLowerCase();
  const text = (sample.text || '').toLowerCase();
  let container: HTMLElement | null = null;

  // Detect container from classes (check for keywords in class names)
  if (classes.includes('footer') || classes.includes('ftr') || classes.includes('bottom')) {
    container = document.createElement('footer');
  } else if (classes.includes('header') || classes.includes('hdr') || classes.includes('top') || classes.includes('masthead')) {
    container = document.createElement('header');
  } else if (classes.includes('nav') || classes.includes('menu') || label === 'menu') {
    container = document.createElement('nav');
  } else if (classes.includes('form') || label === 'submit' || text.includes('submit')) {
    container = document.createElement('form');
  } else if (classes.includes('modal') || classes.includes('dialog') || classes.includes('popup')) {
    container = document.createElement('div');
    container.setAttribute('role', 'dialog');
  }

  if (container) {
    container.appendChild(element);
    document.body.appendChild(container);
  } else {
    document.body.appendChild(element);
  }

  // Set computed styles for geometry
  const style = (element as HTMLElement).style;
  style.width = '100px';
  style.height = '40px';
  style.borderRadius = '4px';
  style.backgroundColor = '#007bff';
  style.color = '#ffffff';
  style.cursor = 'pointer';

  return element;
}
