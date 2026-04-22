/**
 * Bootstrap Knowledge Base with Training Patterns
 *
 * Loads 1,623 training patterns from EC2 data and populates the KnowledgeBase.
 * This creates the initial pattern database for MORPHEUS.
 *
 * Usage:
 *   npm run bootstrap
 */

import { KnowledgeBase } from '../src/learning/KnowledgeBase';
import { CVLEncoder } from '../src/core/CVLEncoder';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import type { Pattern } from '../src/types/Pattern';
import type { SceneGraph } from '../src/types/SceneGraph';

interface TrainingPattern {
  label: string;
  cvl: string;
  sceneGraph: SceneGraph;
  domain: string;
  framework?: string;
  confidence: number;
  metadata?: {
    url?: string;
    context?: string;
  };
}

async function bootstrap() {
  console.log('🚀 Bootstrapping MORPHEUS Knowledge Base...\n');

  const kb = new KnowledgeBase();
  const encoder = new CVLEncoder();

  // Path to training data (from EC2 or local)
  const trainingDataPath = join(__dirname, '../../data/training_patterns.json');

  if (!existsSync(trainingDataPath)) {
    console.error('❌ Training data not found at:', trainingDataPath);
    console.log('\nExpected format:');
    console.log(JSON.stringify({
      patterns: [
        {
          label: 'login_button',
          sceneGraph: { /* ... */ },
          domain: 'example.com',
          framework: 'react',
          confidence: 0.95,
          metadata: { url: 'https://example.com/login' }
        }
      ]
    }, null, 2));
    process.exit(1);
  }

  console.log('📂 Loading training data from:', trainingDataPath);

  let trainingData: { patterns: TrainingPattern[] };
  try {
    const data = readFileSync(trainingDataPath, 'utf-8');
    trainingData = JSON.parse(data);
  } catch (error) {
    console.error('❌ Failed to parse training data:', error);
    process.exit(1);
  }

  if (!trainingData.patterns || !Array.isArray(trainingData.patterns)) {
    console.error('❌ Invalid training data format. Expected { patterns: [...] }');
    process.exit(1);
  }

  console.log(`📊 Found ${trainingData.patterns.length} training patterns\n`);

  // Statistics
  let imported = 0;
  let skipped = 0;
  let errors = 0;

  const labelCounts: { [label: string]: number } = {};
  const domainCounts: { [domain: string]: number } = {};
  const frameworkCounts: { [framework: string]: number } = {};

  // Import patterns
  console.log('⚙️  Importing patterns...');

  for (const trainingPattern of trainingData.patterns) {
    try {
      // Validate pattern
      if (!trainingPattern.label || !trainingPattern.sceneGraph) {
        skipped++;
        continue;
      }

      // Generate CVL if not provided
      let cvl = trainingPattern.cvl;
      if (!cvl) {
        cvl = encoder.encode(trainingPattern.sceneGraph);
      }

      // Create pattern
      const pattern: Pattern = {
        id: `bootstrap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        cvl,
        label: trainingPattern.label,
        confidence: trainingPattern.confidence || 0.85,
        sceneGraph: trainingPattern.sceneGraph,
        domain: trainingPattern.domain || 'unknown',
        framework: trainingPattern.framework || trainingPattern.sceneGraph.framework?.name,
        learnedFrom: 'bootstrap',
        timestamp: Date.now(),
        usageCount: 0,
        metadata: {
          url: trainingPattern.metadata?.url,
          context: trainingPattern.metadata?.context,
          validated: true
        }
      };

      kb.addPattern(pattern);
      imported++;

      // Update statistics
      labelCounts[pattern.label] = (labelCounts[pattern.label] || 0) + 1;
      domainCounts[pattern.domain] = (domainCounts[pattern.domain] || 0) + 1;
      if (pattern.framework) {
        frameworkCounts[pattern.framework] = (frameworkCounts[pattern.framework] || 0) + 1;
      }

      // Progress indicator
      if (imported % 100 === 0) {
        process.stdout.write(`\r   Imported: ${imported} patterns...`);
      }
    } catch (error) {
      errors++;
      console.error(`\n⚠️  Error importing pattern:`, error);
    }
  }

  console.log(`\r   Imported: ${imported} patterns    \n`);

  // Persist to storage
  console.log('💾 Persisting to storage...');
  kb.persist();

  // Display statistics
  console.log('\n✅ Bootstrap complete!\n');
  console.log('📈 Statistics:');
  console.log(`   Total patterns: ${imported}`);
  console.log(`   Skipped: ${skipped}`);
  console.log(`   Errors: ${errors}`);
  console.log(`   Unique labels: ${Object.keys(labelCounts).length}`);
  console.log(`   Unique domains: ${Object.keys(domainCounts).length}`);
  console.log(`   Frameworks: ${Object.keys(frameworkCounts).length}`);

  // Top labels
  console.log('\n🏷️  Top 10 Labels:');
  const topLabels = Object.entries(labelCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  for (const [label, count] of topLabels) {
    console.log(`   ${label}: ${count}`);
  }

  // Top domains
  console.log('\n🌐 Top 10 Domains:');
  const topDomains = Object.entries(domainCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  for (const [domain, count] of topDomains) {
    console.log(`   ${domain}: ${count}`);
  }

  // Frameworks
  console.log('\n⚛️  Frameworks:');
  for (const [framework, count] of Object.entries(frameworkCounts).sort((a, b) => b[1] - a[1])) {
    console.log(`   ${framework}: ${count}`);
  }

  // KB stats
  const stats = kb.getStats();
  console.log('\n📊 Knowledge Base Stats:');
  console.log(`   Total patterns: ${stats.totalPatterns}`);
  console.log(`   Average usage: ${stats.avgUsageCount.toFixed(2)}`);
  console.log(`   Last updated: ${new Date(stats.lastUpdated).toISOString()}`);

  console.log('\n🎉 Knowledge Base is ready for use!');
  console.log(`   Storage: ${join(__dirname, '../../data/learned_patterns.json')}`);
}

// Run bootstrap
bootstrap().catch(error => {
  console.error('❌ Bootstrap failed:', error);
  process.exit(1);
});
