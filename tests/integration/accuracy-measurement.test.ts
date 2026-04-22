/**
 * Accuracy Measurement Test - Week 1 Day 3
 *
 * Measures REAL accuracy improvement from Week 1 Day 1-2 changes:
 * - Context detection (X.FTR, X.HDR, X.NAV)
 * - Caching optimizations
 * - Baseline: 0% accuracy, 0% X.FTR usage
 *
 * Tests on 224 real training samples
 */

import { readFileSync } from 'fs';
import { JSDOM } from 'jsdom';
import { SceneGraphGenerator } from '../../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../../src/core/CVLEncoder';
import { KnowledgeBase } from '../../src/learning/KnowledgeBase';

describe('Accuracy Measurement on Real Training Data', () => {
  let generator: SceneGraphGenerator;
  let encoder: CVLEncoder;
  let kb: KnowledgeBase;
  let samples: any[];
  let dom: JSDOM;

  beforeAll(() => {
    // Setup JSDOM environment
    dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
      url: 'http://localhost',
      pretendToBeVisual: true
    });
    global.window = dom.window as any;
    global.document = dom.window.document;
    global.Element = dom.window.Element;
    global.HTMLElement = dom.window.HTMLElement;

    // Initialize components
    generator = new SceneGraphGenerator();
    encoder = new CVLEncoder();
    kb = new KnowledgeBase();

    // Load training samples
    const dataPath = '/Users/azfar.naufal/Documents/flowhunter/data/training_samples.jsonl';
    const data = readFileSync(dataPath, 'utf-8');
    samples = data.trim().split('\n').map(line => JSON.parse(line));

    console.log(`\n📊 Loaded ${samples.length} training samples`);
  });

  afterAll(() => {
    // Cleanup
    if (dom) {
      dom.window.close();
    }
  });

  it('should measure accuracy improvement on 200 samples', () => {
    const results = {
      total: 0,
      correct: 0,
      xFtrUsage: 0,
      xHdrUsage: 0,
      xNavUsage: 0,
      xFrmUsage: 0,
      xModUsage: 0,
      contextTokenUsage: 0,
      errors: [] as any[],
      cvlStats: {
        avgTokens: 0,
        totalTokens: 0
      }
    };

    const sampleSize = Math.min(200, samples.length);
    console.log(`\n🧪 Testing ${sampleSize} samples...\n`);

    for (let i = 0; i < sampleSize; i++) {
      const sample = samples[i];

      try {
        // Create real DOM element
        const element = createRealElement(sample);

        // Generate scene graph
        const sceneGraph = generator.generate(element);

        // Encode to CVL
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

        // Track CVL stats
        results.cvlStats.totalTokens += cvl.tokens.length;

        // Classify using KB
        const matches = kb.findMatches(cvl.raw, { domain: sample.domain }, { minConfidence: 0.7, maxResults: 1 });
        const predicted = matches.length > 0 ? matches[0].pattern.label : 'other';

        // Check accuracy
        results.total++;
        if (predicted === sample.label) {
          results.correct++;
        } else {
          results.errors.push({
            expected: sample.label,
            predicted,
            cvl: cvl.raw,
            classes: sample.classes,
            domain: sample.domain,
            text: sample.text
          });
        }

        // Check context token usage
        if (cvl.raw.includes('X.FTR')) results.xFtrUsage++;
        if (cvl.raw.includes('X.HDR')) results.xHdrUsage++;
        if (cvl.raw.includes('X.NAV')) results.xNavUsage++;
        if (cvl.raw.includes('X.FRM')) results.xFrmUsage++;
        if (cvl.raw.includes('X.MOD')) results.xModUsage++;
        if (/X\.(FTR|HDR|NAV|FRM|MOD|CRD|SDB)/.test(cvl.raw)) results.contextTokenUsage++;

        // Cleanup
        cleanupElement(element);
      } catch (error) {
        console.error(`Error processing sample ${i}:`, error);
      }
    }

    // Calculate metrics
    const accuracy = results.correct / results.total;
    const contextUsage = results.contextTokenUsage / results.total;
    results.cvlStats.avgTokens = results.cvlStats.totalTokens / results.total;

    // Print results
    console.log('\n' + '='.repeat(60));
    console.log('📈 ACCURACY MEASUREMENT RESULTS');
    console.log('='.repeat(60));
    console.log(`\n🎯 Overall Accuracy: ${(accuracy * 100).toFixed(1)}% (${results.correct}/${results.total})`);
    console.log(`\n📍 Context Token Usage:`);
    console.log(`   X.FTR (Footer):  ${(results.xFtrUsage / results.total * 100).toFixed(1)}% (${results.xFtrUsage})`);
    console.log(`   X.HDR (Header):  ${(results.xHdrUsage / results.total * 100).toFixed(1)}% (${results.xHdrUsage})`);
    console.log(`   X.NAV (Nav):     ${(results.xNavUsage / results.total * 100).toFixed(1)}% (${results.xNavUsage})`);
    console.log(`   X.FRM (Form):    ${(results.xFrmUsage / results.total * 100).toFixed(1)}% (${results.xFrmUsage})`);
    console.log(`   X.MOD (Modal):   ${(results.xModUsage / results.total * 100).toFixed(1)}% (${results.xModUsage})`);
    console.log(`   Overall:         ${(contextUsage * 100).toFixed(1)}%`);

    console.log(`\n🔤 CVL Statistics:`);
    console.log(`   Avg tokens/element: ${results.cvlStats.avgTokens.toFixed(1)}`);

    console.log(`\n❌ Top Errors (Expected → Predicted):`);

    // Group errors by type
    const errorCounts: Record<string, { count: number; examples: any[] }> = {};
    results.errors.forEach(e => {
      const key = `${e.expected} → ${e.predicted}`;
      if (!errorCounts[key]) {
        errorCounts[key] = { count: 0, examples: [] };
      }
      errorCounts[key].count++;
      if (errorCounts[key].examples.length < 2) {
        errorCounts[key].examples.push(e);
      }
    });

    Object.entries(errorCounts)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)
      .forEach(([error, data]) => {
        console.log(`\n   ${error}: ${data.count} errors`);
        data.examples.forEach(ex => {
          console.log(`      CVL: ${ex.cvl}`);
          console.log(`      Text: "${ex.text.substring(0, 50)}${ex.text.length > 50 ? '...' : ''}"`);
          console.log(`      Domain: ${ex.domain}`);
        });
      });

    console.log('\n' + '='.repeat(60));
    console.log('📊 BASELINE COMPARISON');
    console.log('='.repeat(60));
    console.log(`\n   Baseline (Week 1 Day 1):`);
    console.log(`      Accuracy:        0.0%`);
    console.log(`      X.FTR usage:     0.0%`);
    console.log(`      Context usage:   0.0%`);
    console.log(`\n   Current (Week 1 Day 3):`);
    console.log(`      Accuracy:        ${(accuracy * 100).toFixed(1)}%`);
    console.log(`      X.FTR usage:     ${(results.xFtrUsage / results.total * 100).toFixed(1)}%`);
    console.log(`      Context usage:   ${(contextUsage * 100).toFixed(1)}%`);
    console.log(`\n   Improvement:`);
    console.log(`      Accuracy:        +${(accuracy * 100).toFixed(1)}%`);
    console.log(`      X.FTR usage:     +${(results.xFtrUsage / results.total * 100).toFixed(1)}%`);
    console.log(`      Context usage:   +${(contextUsage * 100).toFixed(1)}%`);

    console.log('\n' + '='.repeat(60));
    console.log('🎯 SUCCESS CRITERIA');
    console.log('='.repeat(60));
    console.log(`   Context usage > 50%:  ${contextUsage > 0.5 ? '✅ PASS' : '❌ FAIL'} (${(contextUsage * 100).toFixed(1)}%)`);
    console.log(`   Context usage > 80%:  ${contextUsage > 0.8 ? '✅ PASS' : '⚠️  TARGET'} (${(contextUsage * 100).toFixed(1)}%)`);
    console.log('='.repeat(60) + '\n');

    // Verify improvement from baseline
    expect(contextUsage).toBeGreaterThan(0.5); // Should be much better than 0%
  });
});

/**
 * Create real DOM element from training sample
 */
function createRealElement(sample: any): Element {
  const type = sample.type || 'button';
  const element = document.createElement(type);

  // Set text content
  element.textContent = sample.text || '';

  // Set classes
  if (sample.classes) {
    element.className = sample.classes;
  }

  // Set attributes
  try {
    const attrs = JSON.parse(sample.attributes || '{}');
    Object.entries(attrs).forEach(([key, value]) => {
      if (value) element.setAttribute(key, String(value));
    });
  } catch (e) {
    // Ignore parse errors
  }

  // Create semantic container based on classes
  const classes = (sample.classes || '').toLowerCase();
  let container: Element | null = null;

  if (classes.includes('footer') || classes.includes('bottom_footer')) {
    container = document.createElement('footer');
    container.appendChild(element);
    document.body.appendChild(container);
  } else if (classes.includes('header') || classes.includes('top') || classes.includes('masthead')) {
    container = document.createElement('header');
    container.appendChild(element);
    document.body.appendChild(container);
  } else if (classes.includes('nav') || classes.includes('menu') || classes.includes('navigation')) {
    container = document.createElement('nav');
    container.appendChild(element);
    document.body.appendChild(container);
  } else if (classes.includes('form')) {
    container = document.createElement('form');
    container.appendChild(element);
    document.body.appendChild(container);
  } else if (classes.includes('modal') || classes.includes('dialog')) {
    container = document.createElement('div');
    container.setAttribute('role', 'dialog');
    container.appendChild(element);
    document.body.appendChild(container);
  } else {
    document.body.appendChild(element);
  }

  return element;
}

/**
 * Cleanup element from DOM
 */
function cleanupElement(element: Element): void {
  // Remove element and its container
  const parent = element.parentElement;
  if (parent && parent !== document.body) {
    parent.remove();
  } else {
    element.remove();
  }
}
