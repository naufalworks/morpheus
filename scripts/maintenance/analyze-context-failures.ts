/**
 * Analyze why context tokens are missing
 */

import { readFileSync } from 'fs';
import { JSDOM } from 'jsdom';
import { SceneGraphGenerator } from '../src/core/SceneGraphGenerator';
import { CVLEncoder } from '../src/core/CVLEncoder';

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

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  url: 'http://localhost',
  pretendToBeVisual: true
});

(global as any).window = dom.window;
(global as any).document = dom.window.document;

const generator = new SceneGraphGenerator();
const encoder = new CVLEncoder();

// Load samples
const data = readFileSync('/Users/azfar.naufal/Documents/flowhunter/data/training_samples.jsonl', 'utf-8');
const samples = data.trim().split('\n').map(line => JSON.parse(line) as TrainingSample);

console.log('Analyzing samples without context tokens...\n');

let noContextCount = 0;
const noContextExamples: any[] = [];

for (const sample of samples) {
  try {
    const doc = dom.window.document;
    
    // Parse attributes
    let attrs: any = {};
    try {
      attrs = JSON.parse(sample.attributes);
    } catch (e) {
      attrs = {};
    }

    // Create element
    let element: Element;
    switch (sample.type) {
      case 'button':
        element = doc.createElement('button');
        break;
      case 'link':
        element = doc.createElement('a');
        if (attrs.href) element.setAttribute('href', attrs.href);
        break;
      case 'input':
        element = doc.createElement('input');
        break;
      default:
        element = doc.createElement('div');
    }

    if (sample.text) element.textContent = sample.text;
    if (sample.classes) element.className = sample.classes;
    if (attrs.id) element.setAttribute('id', attrs.id);
    if (attrs.name) element.setAttribute('name', attrs.name);

    doc.body.appendChild(element);

    // Generate scene graph and CVL
    const sceneGraph = generator.generate(element);
    const cvl = encoder.encode(sceneGraph);

    // Check if context token is missing
    const hasContext = cvl.tokens.some(t => t.startsWith('X.'));
    
    if (!hasContext) {
      noContextCount++;
      
      if (noContextExamples.length < 10) {
        noContextExamples.push({
          label: sample.label,
          type: sample.type,
          text: sample.text.substring(0, 50),
          classes: sample.classes,
          id: attrs.id,
          cvl: cvl.raw,
          parentChain: sceneGraph.structure.parentChain,
          containerType: sceneGraph.structure.containerType
        });
      }
    }

    element.remove();
  } catch (e) {
    // Skip
  }
}

console.log(`Samples without context: ${noContextCount}/${samples.length} (${((noContextCount/samples.length)*100).toFixed(1)}%)\n`);
console.log('Examples:\n');

for (const ex of noContextExamples) {
  console.log(`Label: ${ex.label} (${ex.type})`);
  console.log(`Text: "${ex.text}"`);
  console.log(`Classes: ${ex.classes}`);
  console.log(`ID: ${ex.id || 'none'}`);
  console.log(`CVL: ${ex.cvl}`);
  console.log(`Parent Chain: ${ex.parentChain.join(' > ')}`);
  console.log(`Container Type: ${ex.containerType || 'NONE'}`);
  console.log('---\n');
}
