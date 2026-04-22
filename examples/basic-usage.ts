/**
 * Basic MORPHEUS Usage Example
 * 
 * This example shows how to classify a single DOM element.
 */

import { Morpheus } from '../src/core/Morpheus';

async function main() {
  // Create classifier instance
  const morpheus = new Morpheus();

  // Get a button element from the page
  const button = document.querySelector('.login-button');
  
  if (!button) {
    console.error('Button not found');
    return;
  }

  // Classify the element
  const result = await morpheus.classify(button);

  // Display results
  console.log('Classification Result:');
  console.log('  Label:', result.label);           // "login"
  console.log('  Confidence:', result.confidence); // 0.95
  console.log('  Source:', result.source);         // "kb" or "claude"
  console.log('  Latency:', result.latency, 'ms'); // 0.22ms

  // Check confidence
  if (result.confidence > 0.9) {
    console.log('✅ High confidence classification');
  } else {
    console.log('⚠️ Low confidence, may need review');
  }
}

main().catch(console.error);
