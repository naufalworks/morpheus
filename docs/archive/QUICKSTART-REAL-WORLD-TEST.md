# MORPHEUS Real-World Testing - Quick Start

## Files Created

1. **test-real-world.ts** - Main test script (400+ lines)
   - Tests 22 websites across 7 categories
   - Classifies 20 elements per site (400+ total)
   - Tracks KB hit rate, latency, cost, learning

2. **test-quick-validation.ts** - Quick validation test
   - Tests single site (example.com)
   - Verifies all components work
   - Run before full test

3. **README-REAL-WORLD-TEST.md** - Comprehensive guide
   - Setup instructions
   - Expected results
   - Troubleshooting
   - Manual validation guide

4. **run-real-world-test.sh** - Automated runner script
   - Checks dependencies
   - Installs Playwright if needed
   - Runs full test suite

## Quick Start

### Option 1: Automated (Recommended)
```bash
./run-real-world-test.sh
```

### Option 2: Manual
```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install chromium

# Run quick validation (30 seconds)
npm run test:quick

# Run full test suite (5-10 minutes)
npm run test:real-world
```

## What Gets Tested

### 22 Websites Across 7 Categories

**E-commerce:** Amazon, eBay, Etsy  
**Social:** GitHub, Twitter, LinkedIn  
**SaaS:** Notion, Figma, Vercel, Stripe  
**News:** TechCrunch, Hacker News, The Verge  
**Auth:** Google, Microsoft, Facebook login pages  
**Productivity:** Google, Dropbox, Slack  
**Developer:** Stack Overflow, npm  

### Per Site
- Find all interactive elements (buttons, links, inputs)
- Test up to 20 elements
- Generate scene graph from DOM
- Encode to CVL tokens
- Classify with ContinuousLearner
- Track: label, confidence, source, latency, learned

## Expected Results

### First Run (Cold KB)
- KB Hit Rate: 10-30%
- Claude Calls: 70-90%
- Patterns Learned: 100-200
- Avg Latency: 500-1000ms
- Cost: $0.50-$1.00

### Second Run (Warm KB)
- KB Hit Rate: 60-80%
- Claude Calls: 20-40%
- Patterns Learned: 20-50
- Avg Latency: 100-300ms
- Cost: $0.10-$0.30

### Third Run (Hot KB)
- KB Hit Rate: 85-95%
- Claude Calls: 5-15%
- Patterns Learned: 5-15
- Avg Latency: 10-50ms
- Cost: $0.01-$0.05

## Output

### Console
Real-time progress with:
- Site being tested
- Elements found
- Classification progress
- Results per site
- Final summary with metrics

### JSON File
Saved to: `test-results/real-world-{timestamp}.json`

Contains:
- Full test metadata
- Per-site results
- Per-element results (CVL, label, confidence, source, latency)
- Aggregated metrics
- Category breakdowns

## Manual Accuracy Validation

After test completes:

1. Open saved JSON file
2. Review sample of classifications (50-100 elements)
3. Check if labels match element purpose
4. Calculate: `(correct_labels / total_sampled) * 100`

Example validation:
```json
{
  "text": "Sign in",
  "cvl": "E.BTN C.BLU S.RND Z.MD A.CLK A.SUB X.FRM T.LOG",
  "label": "login_button",
  "confidence": 0.92
}
```
✅ Correct - "Sign in" button labeled as "login_button"

## Troubleshooting

### Timeout Errors
Some sites may be slow or block automation. Script handles this gracefully.

### Claude API Unavailable
Falls back to KB matches with reduced confidence.

### Memory Issues
```bash
node --max-old-space-size=4096 -r ts-node/register test-real-world.ts
```

## Next Steps

1. Run quick validation: `npm run test:quick`
2. Run full test: `npm run test:real-world`
3. Review results in `test-results/`
4. Validate accuracy on sample
5. Run again to measure learning improvement
6. Integrate into FlowMind when validated

## Key Metrics to Watch

- **KB Hit Rate:** Should increase with each run (target: 90%)
- **Avg Latency:** Should decrease with each run (target: <50ms)
- **Patterns Learned:** Should decrease with each run (fewer unknowns)
- **Cost:** Should decrease with each run (fewer Claude calls)
- **Accuracy:** Should stay high (target: 95%)
