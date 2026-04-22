/**
 * Custom Vocabulary Example
 * 
 * This example shows how to use a custom CVL vocabulary.
 */

import { Morpheus } from '../src/core/Morpheus';

async function main() {
  // Create classifier with custom vocabulary
  const morpheus = new Morpheus({
    vocabularyPath: './my-custom-vocabulary.json',
    confidenceThreshold: 0.9,  // Higher threshold = more Claude calls
    enableLearning: true,       // Auto-learn from Claude
    maxTokens: 15              // Allow more tokens per element
  });

  const button = document.querySelector('button');
  const result = await morpheus.classify(button!);

  console.log('Result:', result);
}

main().catch(console.error);
