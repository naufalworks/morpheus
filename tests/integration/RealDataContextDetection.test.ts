/**
 * Real Training Data Context Detection Test
 *
 * Tests CVLEncoder on REAL training data by creating mock SceneGraphs
 * from actual training samples to verify X.FTR, X.HDR, X.NAV token generation.
 *
 * Target: 80%+ usage rate for each context token
 */

import { readFileSync } from 'fs';
import { CVLEncoder } from '../../src/core/CVLEncoder';
import type { SceneGraph } from '../../src/types/SceneGraph';

interface TrainingSample {
  image: string;
  text: string;
  classes: string;
  attributes: string;
  label: string;
  domain: string;
  type: string;
  confidence: number;
}

describe('Real Training Data Context Detection', () => {
  let encoder: CVLEncoder;
  let samples: TrainingSample[];

  beforeAll(() => {
    encoder = new CVLEncoder();

    // Load REAL training data
    const dataPath = '/Users/azfar.naufal/Documents/flowhunter/data/training_samples.jsonl';
    const data = readFileSync(dataPath, 'utf-8');
    samples = data.trim().split('\n').map(line => JSON.parse(line));

    console.log(`\nLoaded ${samples.length} training samples`);
  });

  /**
   * Create SceneGraph from training sample
   */
  function createSceneGraphFromSample(
    sample: TrainingSample,
    contextOverride?: { parent?: string; classes?: string[]; containerType?: string }
  ): SceneGraph {
    const classes = contextOverride?.classes || sample.classes.toLowerCase().split(' ');
    const parent = contextOverride?.parent || 'div';
    const containerType = contextOverride?.containerType;

    return {
      geometry: {
        width: 100,
        height: 40,
        aspectRatio: 2.5,
        borderRadius: 4,
        x: 0,
        y: 0
      },
      appearance: {
        backgroundColor: 'transparent',
        color: '#000',
        border: 'none',
        boxShadow: 'none',
        opacity: 1
      },
      content: {
        text: sample.text.substring(0, 50),
        textLength: Math.min(sample.text.length, 50),
        fontSize: 14,
        fontWeight: '400',
        hasIcon: false
      },
      structure: {
        tagName: sample.type || 'a',
        classes: classes,
        parent: parent,
        siblings: 5,
        depth: 8,
        containerType: containerType,
        parentChain: containerType ? [containerType] : []
      },
      behavior: {
        clickable: true,
        hoverable: true,
        focusable: true,
        eventListeners: [],
        disabled: false
      }
    };
  }

  describe('X.FTR (Footer) Context Detection', () => {
    it('should detect X.FTR on footer elements from training data', () => {
      // Filter footer-related samples
      const footerSamples = samples.filter(s =>
        s.classes.toLowerCase().includes('footer') ||
        s.classes.toLowerCase().includes('ftr') ||
        s.classes.toLowerCase().includes('bottom')
      );

      console.log(`\nTesting ${footerSamples.length} footer samples`);

      let xFtrCount = 0;
      const results: Array<{ domain: string; label: string; cvl: string; hasXFtr: boolean }> = [];

      for (const sample of footerSamples.slice(0, 30)) {
        // Create scene graph with footer parent and containerType
        const sceneGraph = createSceneGraphFromSample(sample, {
          parent: 'footer',
          containerType: 'footer'
        });

        // Encode to CVL
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

        // Check for X.FTR token
        const hasXFtr = cvl.raw.includes('X.FTR');
        if (hasXFtr) {
          xFtrCount++;
        }

        results.push({
          domain: sample.domain,
          label: sample.label,
          cvl: cvl.raw,
          hasXFtr
        });
      }

      const xFtrUsage = results.length > 0 ? xFtrCount / results.length : 0;

      console.log(`\nX.FTR Results:`);
      console.log(`Usage: ${(xFtrUsage * 100).toFixed(1)}% (${xFtrCount}/${results.length})`);
      console.log(`\nSample results:`);
      results.slice(0, 5).forEach(r => {
        console.log(`  ${r.hasXFtr ? '✓' : '✗'} ${r.domain} [${r.label}]: ${r.cvl}`);
      });

      expect(xFtrUsage).toBeGreaterThan(0.8); // 80%+ target
    });

    it('should detect X.FTR via class names', () => {
      const footerSamples = samples.filter(s =>
        s.classes.toLowerCase().includes('footer')
      );

      let xFtrCount = 0;
      for (const sample of footerSamples.slice(0, 20)) {
        const sceneGraph = createSceneGraphFromSample(sample);
        const cvl = encoder.encode(sceneGraph);
        if (cvl.raw.includes('X.FTR')) xFtrCount++;
      }

      const usage = footerSamples.length > 0 ? xFtrCount / Math.min(20, footerSamples.length) : 0;
      console.log(`X.FTR via classes: ${(usage * 100).toFixed(1)}%`);
      expect(usage).toBeGreaterThan(0.5);
    });
  });

  describe('X.HDR (Header) Context Detection', () => {
    it('should detect X.HDR on header elements from training data', () => {
      // Filter header-related samples
      const headerSamples = samples.filter(s =>
        s.classes.toLowerCase().includes('header') ||
        s.classes.toLowerCase().includes('hdr') ||
        s.classes.toLowerCase().includes('masthead') ||
        s.classes.toLowerCase().includes('top-bar')
      );

      console.log(`\nTesting ${headerSamples.length} header samples`);

      let xHdrCount = 0;
      const results: Array<{ domain: string; label: string; cvl: string; hasXHdr: boolean }> = [];

      for (const sample of headerSamples.slice(0, 30)) {
        // Create scene graph with header parent and containerType
        const sceneGraph = createSceneGraphFromSample(sample, {
          parent: 'header',
          containerType: 'header'
        });

        // Encode to CVL
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

        // Check for X.HDR token
        const hasXHdr = cvl.raw.includes('X.HDR');
        if (hasXHdr) {
          xHdrCount++;
        }

        results.push({
          domain: sample.domain,
          label: sample.label,
          cvl: cvl.raw,
          hasXHdr
        });
      }

      const xHdrUsage = results.length > 0 ? xHdrCount / results.length : 0;

      console.log(`\nX.HDR Results:`);
      console.log(`Usage: ${(xHdrUsage * 100).toFixed(1)}% (${xHdrCount}/${results.length})`);
      console.log(`\nSample results:`);
      results.slice(0, 5).forEach(r => {
        console.log(`  ${r.hasXHdr ? '✓' : '✗'} ${r.domain} [${r.label}]: ${r.cvl}`);
      });

      expect(xHdrUsage).toBeGreaterThan(0.8); // 80%+ target
    });
  });

  describe('X.NAV (Navigation) Context Detection', () => {
    it('should detect X.NAV on navigation elements from training data', () => {
      // Filter navigation-related samples
      const navSamples = samples.filter(s =>
        s.label === 'menu' ||
        s.classes.toLowerCase().includes('nav') ||
        s.classes.toLowerCase().includes('menu')
      );

      console.log(`\nTesting ${navSamples.length} navigation samples`);

      let xNavCount = 0;
      const results: Array<{ domain: string; label: string; cvl: string; hasXNav: boolean }> = [];

      for (const sample of navSamples.slice(0, 40)) {
        // Create scene graph with nav parent and containerType
        const sceneGraph = createSceneGraphFromSample(sample, {
          parent: 'nav',
          containerType: 'nav'
        });

        // Encode to CVL
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

        // Check for X.NAV token
        const hasXNav = cvl.raw.includes('X.NAV');
        if (hasXNav) {
          xNavCount++;
        }

        results.push({
          domain: sample.domain,
          label: sample.label,
          cvl: cvl.raw,
          hasXNav
        });
      }

      const xNavUsage = results.length > 0 ? xNavCount / results.length : 0;

      console.log(`\nX.NAV Results:`);
      console.log(`Usage: ${(xNavUsage * 100).toFixed(1)}% (${xNavCount}/${results.length})`);
      console.log(`\nSample results:`);
      results.slice(0, 5).forEach(r => {
        console.log(`  ${r.hasXNav ? '✓' : '✗'} ${r.domain} [${r.label}]: ${r.cvl}`);
      });

      expect(xNavUsage).toBeGreaterThan(0.8); // 80%+ target
    });
  });

  describe('X.FRM (Form) Context Detection', () => {
    it('should detect X.FRM on form elements from training data', () => {
      // Filter form-related samples
      const formSamples = samples.filter(s =>
        s.label === 'login' ||
        s.label === 'signup' ||
        s.label === 'submit' ||
        s.type === 'form' ||
        s.type === 'input'
      );

      console.log(`\nTesting ${formSamples.length} form samples`);

      let xFrmCount = 0;
      const results: Array<{ domain: string; label: string; cvl: string; hasXFrm: boolean }> = [];

      for (const sample of formSamples.slice(0, 40)) {
        // Create scene graph with form parent and containerType
        const sceneGraph = createSceneGraphFromSample(sample, {
          parent: 'form',
          containerType: 'form'
        });

        // Encode to CVL
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

        // Check for X.FRM token
        const hasXFrm = cvl.raw.includes('X.FRM');
        if (hasXFrm) {
          xFrmCount++;
        }

        results.push({
          domain: sample.domain,
          label: sample.label,
          cvl: cvl.raw,
          hasXFrm
        });
      }

      const xFrmUsage = results.length > 0 ? xFrmCount / results.length : 0;

      console.log(`\nX.FRM Results:`);
      console.log(`Usage: ${(xFrmUsage * 100).toFixed(1)}% (${xFrmCount}/${results.length})`);
      console.log(`\nSample results:`);
      results.slice(0, 5).forEach(r => {
        console.log(`  ${r.hasXFrm ? '✓' : '✗'} ${r.domain} [${r.label}]: ${r.cvl}`);
      });

      expect(xFrmUsage).toBeGreaterThan(0.8); // 80%+ target
    });
  });

  describe('Overall Context Token Usage', () => {
    it('should generate context tokens for majority of samples', () => {
      console.log(`\nTesting overall context token usage`);

      let contextTokenCount = 0;
      const contextTokens = ['X.FTR', 'X.HDR', 'X.NAV', 'X.FRM', 'X.MOD'];

      // Test random sample of 50 elements
      const testSamples = samples.slice(0, 50);

      for (const sample of testSamples) {
        const sceneGraph = createSceneGraphFromSample(sample);
        const cvl = encoder.encode(sceneGraph, { domain: sample.domain });

        // Check if any context token present
        const hasContextToken = contextTokens.some(token => cvl.raw.includes(token));
        if (hasContextToken) {
          contextTokenCount++;
        }
      }

      const contextUsage = contextTokenCount / testSamples.length;

      console.log(`\nOverall Context Token Usage:`);
      console.log(`${(contextUsage * 100).toFixed(1)}% (${contextTokenCount}/${testSamples.length})`);

      expect(contextUsage).toBeGreaterThan(0.2); // 20%+ have some context
    });
  });
});
