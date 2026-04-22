# MORPHEUS Real-World Testing Guide

## Overview

The `test-real-world.ts` script tests MORPHEUS on 20+ real websites to validate the entire pipeline:
- Scene graph generation from real DOM elements
- CVL encoding accuracy
- Classification performance
- Continuous learning effectiveness
- Knowledge Base hit rate and latency

## Prerequisites

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install chromium
```

## Running the Test

```bash
# Run the full test suite
ts-node test-real-world.ts
```

## Test Coverage

### Categories (22 sites total)

**E-commerce (3 sites)**
- Amazon
- eBay
- Etsy

**Social Media (3 sites)**
- GitHub
- Twitter
- LinkedIn

**SaaS (4 sites)**
- Notion
- Figma
- Vercel
- Stripe

**News (3 sites)**
- TechCrunch
- Hacker News
- The Verge

**Authentication (3 sites)**
- Google Login
- Microsoft Login
- Facebook Login

**Productivity (3 sites)**
- Google
- Dropbox
- Slack

**Developer Tools (2 sites)**
- Stack Overflow
- npm

## What Gets Tested

For each site:
1. Load page with Playwright
2. Find all interactive elements (buttons, links, inputs)
3. Test up to 20 elements per site
4. For each element:
   - Generate scene graph from DOM
   - Encode to CVL tokens
   - Classify with ContinuousLearner
   - Track: label, confidence, source, latency, learned status

## Metrics Collected

### Per-Site Metrics
- Elements found
- Elements tested
- Elements classified
- KB hits vs Claude calls
- Patterns learned
- Average latency
- Total cost

### Overall Metrics
- Total sites tested
- Total elements classified
- KB hit rate (target: 90%)
- Average latency (target: <1ms)
- Patterns learned
- Total cost (target: <$1 for full test)

### By-Category Metrics
- Sites per category
- Elements per category
- KB hit rate per category
- Average latency per category

## Output

### Console Output
Real-time progress with:
- Site being tested
- Elements found
- Classification progress
- Results per site
- Final summary

### JSON Output
Detailed results saved to:
```
test-results/real-world-{timestamp}.json
```

Contains:
- Full test metadata
- Per-site results
- Per-element results (CVL, label, confidence, source, latency)
- Aggregated metrics
- Category breakdowns

## Manual Accuracy Validation

After the test completes, manually validate accuracy:

1. Open the saved JSON file
2. Review a sample of classifications (50-100 elements)
3. Check if labels match element purpose:
   - Buttons labeled as "button" or specific type
   - Login buttons labeled as "login_button"
   - Search inputs labeled as "search_input"
   - Navigation links labeled correctly
4. Calculate accuracy: `(correct_labels / total_sampled) * 100`

### Example Validation

```json
{
  "selector": "element-5",
  "tagName": "button",
  "text": "Sign in",
  "cvl": "E.BTN C.BLU S.RND Z.MD A.CLK A.SUB X.FRM T.LOG",
  "label": "login_button",
  "confidence": 0.92,
  "source": "knowledge_base"
}
```

**Validation**: ✅ Correct - "Sign in" button correctly labeled as "login_button"

## Expected Results

### Phase 1 (Initial Run - Cold KB)
- KB Hit Rate: 10-30% (few patterns in KB)
- Claude Calls: 70-90%
- Patterns Learned: 100-200
- Avg Latency: 500-1000ms (many Claude calls)
- Cost: $0.50-$1.00

### Phase 2 (Second Run - Warm KB)
- KB Hit Rate: 60-80% (learned patterns)
- Claude Calls: 20-40%
- Patterns Learned: 20-50 (new patterns only)
- Avg Latency: 100-300ms (more KB hits)
- Cost: $0.10-$0.30

### Phase 3 (Third Run - Hot KB)
- KB Hit Rate: 85-95% (well-trained)
- Claude Calls: 5-15%
- Patterns Learned: 5-15 (rare patterns)
- Avg Latency: 10-50ms (mostly KB)
- Cost: $0.01-$0.05

## Troubleshooting

### Timeout Errors
Some sites may be slow or block automation. The script handles this gracefully and continues with other sites.

### Classification Errors
If Claude API is unavailable, the script falls back to KB matches with reduced confidence.

### Memory Issues
Testing 20+ sites with 20 elements each (400+ classifications) may use significant memory. Monitor with:
```bash
node --max-old-space-size=4096 -r ts-node/register test-real-world.ts
```

## Customization

### Test Fewer Sites
Edit `TEST_SITES` in the script to include only specific categories:

```typescript
const TEST_SITES = {
  ecommerce: [
    { url: 'https://www.amazon.com', name: 'Amazon' }
  ]
};
```

### Test More Elements Per Site
Change the limit in `testSite()`:

```typescript
const elementsToTest = elements.slice(0, 50); // Test 50 instead of 20
```

### Adjust Learning Threshold
Configure the learner:

```typescript
this.learner = new ContinuousLearner({
  autoLearn: true,
  minConfidenceToLearn: 0.85 // Higher threshold = fewer patterns learned
});
```

## Next Steps

After running the test:

1. Review the JSON results
2. Validate accuracy on a sample
3. Analyze KB hit rate progression
4. Identify categories with low accuracy
5. Add more training patterns if needed
6. Run again to measure improvement

## Integration with FlowMind

Once validated, integrate MORPHEUS into FlowMind:

```typescript
import { ContinuousLearner } from 'morpheus';

const learner = new ContinuousLearner();
const result = await learner.classify(sceneGraph, cvl);
```

Replace Moondream2 calls in PerceptionEngine with MORPHEUS classifications.
