/**
 * Quick validation script for MORPHEUS real-world test
 *
 * Tests a single site to verify the setup works before running the full suite
 */

import { chromium } from 'playwright';
import { SceneGraphGenerator } from './src/core/SceneGraphGenerator';
import { CVLEncoder } from './src/core/CVLEncoder';
import { ContinuousLearner } from './src/learning/ContinuousLearner';

async function quickTest() {
  console.log('🧪 MORPHEUS Quick Validation Test\n');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    console.log('📍 Testing on: https://example.com');
    await page.goto('https://example.com', { waitUntil: 'domcontentloaded' });

    const elements = await page.$$('a, button, input');
    console.log(`✅ Found ${elements.length} elements\n`);

    if (elements.length === 0) {
      console.log('⚠️  No elements found, but page loaded successfully');
      await browser.close();
      return;
    }

    const element = elements[0];

    // Test scene graph generation
    const sceneGraphData = await element.evaluate((el: Element) => {
      const rect = el.getBoundingClientRect();
      const styles = window.getComputedStyle(el);

      return {
        geometry: {
          width: rect.width,
          height: rect.height,
          aspectRatio: rect.height > 0 ? rect.width / rect.height : 0,
          borderRadius: parseFloat(styles.borderRadius) || 0,
          x: rect.x,
          y: rect.y
        },
        appearance: {
          backgroundColor: styles.backgroundColor,
          color: styles.color,
          border: styles.border,
          boxShadow: styles.boxShadow,
          opacity: parseFloat(styles.opacity)
        },
        content: {
          text: el.textContent?.trim() || '',
          textLength: (el.textContent?.trim() || '').length,
          fontSize: parseFloat(styles.fontSize),
          fontWeight: styles.fontWeight,
          hasIcon: false,
          placeholder: undefined
        },
        structure: {
          tagName: el.tagName.toLowerCase(),
          classes: Array.from(el.classList),
          role: el.getAttribute('role') || undefined,
          ariaLabel: el.getAttribute('aria-label') || undefined,
          parent: el.parentElement?.tagName.toLowerCase() || '',
          siblings: el.parentElement?.children.length || 0,
          id: el.id || undefined
        },
        behavior: {
          clickable: styles.cursor === 'pointer' || el.tagName.toLowerCase() === 'a',
          hoverable: styles.cursor === 'pointer',
          focusable: (el as HTMLElement).tabIndex >= 0,
          eventListeners: [],
          disabled: false
        }
      };
    });

    console.log('✅ Scene graph generated');

    // Test CVL encoding
    const encoder = new CVLEncoder();
    const cvl = encoder.encode(sceneGraphData as any);
    console.log(`✅ CVL encoded: ${cvl.raw}`);

    // Test classification
    const learner = new ContinuousLearner();
    const result = await learner.classify(sceneGraphData as any, cvl.raw);

    console.log(`✅ Classification complete:`);
    console.log(`   Label: ${result.label}`);
    console.log(`   Confidence: ${result.confidence.toFixed(2)}`);
    console.log(`   Source: ${result.source}`);
    console.log(`   Latency: ${result.latency}ms`);

    console.log('\n✅ All components working! Ready for full test.\n');

  } catch (error) {
    console.error('❌ Test failed:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

quickTest().catch(console.error);
