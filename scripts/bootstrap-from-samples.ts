/**
 * Bootstrap KB from training_samples.jsonl
 *
 * Converts JSONL training samples into KB patterns with CVL encoding.
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { KnowledgeBase } from '../src/learning/KnowledgeBase';
import { CVLEncoder } from '../src/core/CVLEncoder';
import type { SceneGraph } from '../src/types/SceneGraph';

interface TrainingSample {
  label: string;
  image: string;
  text: string;
  classes: string;
  attributes: string;
  domain: string;
  type: string;
  confidence: number;
}

function createSceneGraph(sample: TrainingSample): SceneGraph {
  const text = sample.text || '';
  const classes = sample.classes.split(' ').filter(c => c.length > 0);
  const attrs = JSON.parse(sample.attributes || '{}');

  // Infer parent from classes
  let parent = 'div';
  const classStr = sample.classes.toLowerCase();
  if (classStr.includes('footer') || classStr.includes('ftr')) parent = 'footer';
  else if (classStr.includes('header') || classStr.includes('hdr')) parent = 'header';
  else if (classStr.includes('nav') || classStr.includes('menu')) parent = 'nav';
  else if (classStr.includes('form') || classStr.includes('modal')) parent = 'form';

  return {
    geometry: { width: 100, height: 40, aspectRatio: 2.5, borderRadius: 4, x: 0, y: 0 },
    appearance: {
      backgroundColor: 'transparent',
      color: '#000',
      border: 'none',
      boxShadow: 'none',
      opacity: 1
    },
    content: {
      text,
      textLength: text.length,
      fontSize: 14,
      fontWeight: '400',
      hasIcon: false
    },
    structure: {
      tagName: sample.type || 'button',
      classes,
      parent,
      siblings: 3,
      depth: 5,
      id: attrs.id || undefined,
      role: undefined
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

async function bootstrap() {
  console.log('🚀 Bootstrapping KB from training samples...\n');

  const kb = new KnowledgeBase();
  const encoder = new CVLEncoder();

  // Load training samples
  const samplesPath = join(__dirname, '../../data/training_samples.jsonl');
  console.log('📂 Loading:', samplesPath);

  const content = readFileSync(samplesPath, 'utf-8');
  const samples: TrainingSample[] = content.trim().split('\n').map(line => JSON.parse(line));

  console.log(`📊 Found ${samples.length} samples\n`);

  // Convert to patterns
  console.log('⚙️  Converting to patterns...');
  let imported = 0;
  let skipped = 0;

  const labelCounts: Record<string, number> = {};

  for (const sample of samples) {
    try {
      // Skip low confidence samples
      if (sample.confidence < 0.5) {
        skipped++;
        continue;
      }

      const sceneGraph = createSceneGraph(sample);
      const context = { url: `https://${sample.domain}`, domain: sample.domain };
      const cvlResult = encoder.encode(sceneGraph, context);

      kb.learn(
        cvlResult.raw,
        sample.label,
        sample.confidence,
        sceneGraph,
        context
      );

      imported++;
      labelCounts[sample.label] = (labelCounts[sample.label] || 0) + 1;

      if (imported % 50 === 0) {
        process.stdout.write(`\r   Imported: ${imported}...`);
      }
    } catch (error) {
      skipped++;
      console.error(`\n⚠️  Error importing sample:`, error);
    }
  }

  console.log(`\r   Imported: ${imported} patterns    \n`);

  // Persist
  console.log('💾 Persisting...');
  await kb.flush();

  // Stats
  console.log('\n✅ Bootstrap complete!\n');
  console.log('📈 Statistics:');
  console.log(`   Imported: ${imported}`);
  console.log(`   Skipped: ${skipped}`);
  console.log(`   Unique labels: ${Object.keys(labelCounts).length}`);

  console.log('\n🏷️  Labels:');
  const sortedLabels = Object.entries(labelCounts).sort((a, b) => b[1] - a[1]);
  for (const [label, count] of sortedLabels) {
    console.log(`   ${label}: ${count}`);
  }

  const stats = kb.getStats();
  console.log('\n📊 KB Stats:');
  console.log(`   Total patterns: ${stats.totalPatterns}`);
  console.log(`   Avg usage: ${stats.avgUsageCount.toFixed(2)}`);

  console.log('\n🎉 KB ready!');
}

bootstrap().catch(error => {
  console.error('❌ Bootstrap failed:', error);
  process.exit(1);
});
