/**
 * Batch Processing Example
 * 
 * This example shows how to classify multiple elements efficiently.
 */

import { SceneGraphGenerator } from '../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../src/core/CVLEncoder';
import { KnowledgeBase } from '../src/learning/KnowledgeBase';

async function main() {
  // Create instances
  const generator = new SceneGraphGenerator();
  const encoder = new CVLEncoder();
  const kb = new KnowledgeBase();

  // Get all buttons on the page
  const buttons = Array.from(document.querySelectorAll('button'));
  console.log(`Found ${buttons.length} buttons`);

  // Generate scene graphs in batch (faster)
  const sceneGraphs = generator.generateBatch(buttons);

  // Encode to CVL
  const cvlSequences = sceneGraphs.map(sg => encoder.encode(sg));

  // Classify each
  const results = cvlSequences.map((cvl, index) => {
    const matches = kb.findMatches(cvl.raw, { domain: window.location.hostname });
    return {
      element: buttons[index],
      cvl: cvl.raw,
      label: matches[0]?.pattern.label || 'unknown',
      confidence: matches[0]?.similarity || 0
    };
  });

  // Display results
  console.log('\nClassification Results:');
  results.forEach((result, i) => {
    console.log(`${i + 1}. ${result.label} (${(result.confidence * 100).toFixed(1)}%)`);
    console.log(`   CVL: ${result.cvl}`);
  });
}

main().catch(console.error);
