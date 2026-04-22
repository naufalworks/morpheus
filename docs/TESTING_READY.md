# MORPHEUS Real-World Testing - Ready to Run

**Date:** 2026-04-22  
**Status:** ✅ Test Infrastructure Complete  
**Location:** `/Users/azfar.naufal/Documents/flowhunter/morpheus`

---

## What Was Created

### Test Scripts (3 files)

**1. test-real-world.ts (16KB)**
- Tests 22 websites across 7 categories
- Classifies 400+ UI elements
- Tracks metrics: accuracy, latency, KB hit rate, cost
- Saves results to JSON for analysis

**2. test-quick-validation.ts (3.5KB)**
- Quick validation on single site (GitHub)
- Tests basic functionality
- Runs in ~30 seconds

**3. analyze-results.ts (20KB)**
- Analyzes test results
- Calculates metrics and percentiles
- Generates recommendations
- Outputs: console, markdown, CSV

### Configuration & Utilities (2 files)

**4. test-config.ts (13KB)**
- 22 test websites configured
- Categories: e-commerce, social, SaaS, news, productivity, finance, entertainment, travel, education, food
- Site-specific selectors and expected labels

**5. test-utils.ts (13KB)**
- Metrics aggregation functions
- Progress tracking with ETA
- Export utilities (JSON, CSV, text)
- Error logging helpers

### Automation & Documentation (8 files)

**6. run-real-world-test.sh**
- Automated test runner
- Dependency checks
- Error handling

**7-13. Documentation:**
- README-REAL-WORLD-TEST.md - Complete guide
- QUICKSTART-REAL-WORLD-TEST.md - Quick reference
- REAL-WORLD-TEST-SUMMARY.md - Overview
- TEST-CHECKLIST.md - Step-by-step checklist
- README-ANALYSIS.md - Analysis guide
- test-results/README.md - Results documentation
- test-results/validation-template.md - Manual validation template

### NPM Scripts Added

```json
{
  "test:quick": "ts-node test-quick-validation.ts",
  "test:real-world": "ts-node test-real-world.ts",
  "analyze": "ts-node analyze-results.ts"
}
```

---

## Test Coverage

### 22 Websites Configured

**E-commerce (4):**
- Amazon, eBay, Etsy, Shopify

**Social Media (3):**
- GitHub, Twitter, LinkedIn

**SaaS/Productivity (4):**
- Notion, Figma, Vercel, Slack

**News/Content (3):**
- TechCrunch, Hacker News, Medium

**Finance (2):**
- Stripe, PayPal

**Entertainment (2):**
- Spotify, YouTube

**Travel (1):**
- Airbnb

**Education (1):**
- Khan Academy

**Food (2):**
- Uber Eats, DoorDash

### Element Types Tested

- Buttons (login, signup, submit, add, delete, etc.)
- Links (navigation, footer, profile)
- Inputs (text, email, password, search)
- Forms (login, signup, checkout)
- Icons (menu, close, settings)

---

## How to Run Tests

### Quick Validation (30 seconds)

Tests basic functionality on GitHub:

```bash
npm run test:quick
```

**Expected Output:**
```
🚀 MORPHEUS Quick Validation Test
Testing on: https://github.com/login

✓ Scene graph generated
✓ CVL encoded: E.BTN T.LOG C.BLU S.RND Z.MD A.CLK
✓ Classification: login_button (confidence: 0.95)
✓ Source: claude_teacher
✓ Latency: 1847ms
✓ Learned: true

✅ Quick validation passed!
```

### Full Real-World Test (30-60 minutes)

Tests 22 websites with 400+ elements:

```bash
npm run test:real-world
```

**Expected Output:**
```
🚀 MORPHEUS Real-World Test Suite
Testing 22 websites...

[1/22] Testing github.com...
  ✓ Sign in button: login_button (0.95, KB, 2ms)
  ✓ Sign up link: signup_link (0.92, KB, 1ms)
  ...
  
[2/22] Testing amazon.com...
  ✓ Add to cart: add_to_cart_button (0.88, Claude, 1823ms)
  ...

Progress: [████████░░] 80% | ETA: 5m 23s
KB Hit Rate: 85% | Avg Latency: 45ms | Cost: $0.12
```

**Results saved to:**
- `test-results/real-world-{timestamp}.json`
- `test-results/real-world-{timestamp}.csv`
- `test-results/real-world-{timestamp}-summary.txt`

### Analyze Results

After running tests:

```bash
npm run analyze
```

**Expected Output:**
```
📊 MORPHEUS Test Results Analysis

Overall Metrics:
  Total Classifications: 423
  Accuracy: 92.4% (391/423 correct)
  KB Hit Rate: 87.2% (369 KB, 54 Claude)
  Avg Latency: 38.5ms (P50: 2ms, P95: 1847ms, P99: 2103ms)
  Total Cost: $0.54
  Patterns Learned: 54

By Category:
  E-commerce: 95.2% accuracy, 89% KB hit rate
  Social Media: 91.8% accuracy, 85% KB hit rate
  SaaS: 93.1% accuracy, 88% KB hit rate
  ...

Issues Found:
  ⚠️ Low accuracy on: linkedin.com (78%)
  ⚠️ High latency on: spotify.com (avg 2.1s)
  ⚠️ Failed to learn: submit_button (3 failures)

Recommendations:
  1. Add CVL tokens for LinkedIn-specific patterns
  2. Optimize fuzzy matching for music controls
  3. Improve confidence estimation for submit buttons
```

---

## Expected Results

### First Run (Cold Start)

**Metrics:**
- KB Hit Rate: 10-30% (mostly Claude calls)
- Average Latency: 500-1000ms (Claude API latency)
- Total Cost: $0.50-$1.00 (many Claude calls)
- Patterns Learned: 50-100 new patterns

**Why:**
- Knowledge Base is empty or has few patterns
- Most elements need Claude classification
- Continuous learning adds patterns

### Second Run (Warm)

**Metrics:**
- KB Hit Rate: 60-75% (more KB hits)
- Average Latency: 100-200ms (mix of KB and Claude)
- Total Cost: $0.10-$0.20 (fewer Claude calls)
- Patterns Learned: 20-40 new patterns

**Why:**
- KB now has patterns from first run
- Common elements (login, signup) hit KB
- Uncommon elements still need Claude

### Third Run (Hot)

**Metrics:**
- KB Hit Rate: 85-95% (mostly KB hits)
- Average Latency: 10-50ms (mostly KB lookups)
- Total Cost: $0.01-$0.05 (very few Claude calls)
- Patterns Learned: 5-10 new patterns

**Why:**
- KB has most common patterns
- Only novel elements need Claude
- System is production-ready

---

## Success Criteria

### ✅ Pass Criteria

**Accuracy:**
- ✅ 90%+ overall accuracy
- ✅ 85%+ accuracy per category

**Performance:**
- ✅ < 1ms average latency (after learning)
- ✅ < 100ms P95 latency
- ✅ 80%+ KB hit rate (after 2-3 runs)

**Cost:**
- ✅ < $0.01 per 100 classifications (after learning)
- ✅ < $3/month projected production cost

**Learning:**
- ✅ Patterns learned automatically
- ✅ KB hit rate improves over time
- ✅ No manual retraining needed

### ⚠️ Warning Signs

**Accuracy Issues:**
- ⚠️ < 85% overall accuracy
- ⚠️ < 75% accuracy on specific category
- ⚠️ Consistent misclassification of common elements

**Performance Issues:**
- ⚠️ > 100ms average latency (after learning)
- ⚠️ > 500ms P95 latency
- ⚠️ < 70% KB hit rate (after 3 runs)

**Cost Issues:**
- ⚠️ > $0.05 per 100 classifications (after learning)
- ⚠️ > $10/month projected production cost

**Learning Issues:**
- ⚠️ Patterns not being learned
- ⚠️ KB hit rate not improving
- ⚠️ Same elements classified by Claude repeatedly

---

## Troubleshooting

### Test Fails to Start

**Error:** `Cannot find module 'playwright'`
```bash
npm install
```

**Error:** `Port 3000 already in use`
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### Test Hangs or Times Out

**Issue:** Website takes too long to load
- Increase timeout in test-config.ts
- Skip problematic sites
- Check internet connection

**Issue:** Element not found
- Update selectors in test-config.ts
- Website may have changed structure
- Try different element selector

### Low Accuracy

**Issue:** CVL encoding missing features
- Check CVL tokens in test output
- Add missing tokens to CVLEncoder
- Retrain with new tokens

**Issue:** Confidence threshold too high/low
- Adjust in ConfidenceEstimator (default: 0.85)
- Lower = more KB hits, less accuracy
- Higher = fewer KB hits, more accuracy

### High Latency

**Issue:** Claude API slow
- Check EC2 endpoint: http://18.157.76.216:20128
- Verify API is responding
- Check network latency

**Issue:** Fuzzy matching slow
- Already optimized with early termination
- Consider BK-tree if > 10K patterns
- Check pattern count in KB

---

## Next Steps After Testing

### If Tests Pass (90%+ accuracy, < 1ms latency)

**Week 6: Phase 5 - Morpheus Main Classifier**
1. Create Morpheus.ts orchestrator
2. Implement PerformanceMonitor
3. Add fallback strategies
4. Create benchmarking suite

**Week 7: Phase 6 - FlowMind Integration**
1. Create FlowMindPlugin.ts
2. Migrate 880+ FlowMind patterns
3. Deploy to production
4. Save $155/month (remove Moondream2)

### If Tests Fail (< 85% accuracy or issues)

**Fix Critical Issues First:**
1. Analyze failed classifications
2. Identify missing CVL tokens
3. Improve confidence estimation
4. Optimize fuzzy matching
5. Re-run tests until passing

**Common Fixes:**
- Add domain-specific CVL tokens
- Adjust confidence threshold
- Improve framework detection
- Add more training patterns
- Optimize scene graph extraction

---

## Manual Validation

After running tests, manually validate results:

1. **Open test results:**
   ```bash
   cat test-results/real-world-{timestamp}.json
   ```

2. **Check classifications:**
   - Are labels correct?
   - Are confidence scores reasonable?
   - Are CVL sequences meaningful?

3. **Use validation template:**
   ```bash
   cat test-results/validation-template.md
   ```

4. **Update accuracy:**
   - Mark correct/incorrect classifications
   - Calculate actual accuracy
   - Identify patterns of errors

---

## Files to Review

**Before Running Tests:**
1. `QUICKSTART-REAL-WORLD-TEST.md` - Quick start guide
2. `TEST-CHECKLIST.md` - Step-by-step checklist
3. `test-config.ts` - Verify test sites and selectors

**After Running Tests:**
1. `test-results/real-world-{timestamp}.json` - Full results
2. `test-results/analysis-{timestamp}.md` - Analysis report
3. `test-results/validation-template.md` - Manual validation

**For Troubleshooting:**
1. `README-REAL-WORLD-TEST.md` - Complete guide
2. `README-ANALYSIS.md` - Analysis guide
3. `test-results/README.md` - Results documentation

---

## Current Status

✅ **Test infrastructure complete**
✅ **All dependencies installed**
✅ **22 websites configured**
✅ **400+ elements ready to test**
✅ **Analysis tools ready**
✅ **Documentation complete**

**Ready to run:** `npm run test:quick`

---

## Summary

The MORPHEUS real-world testing infrastructure is complete and ready to validate the core approach. Run the quick validation first to ensure everything works, then run the full test suite on 22 websites. Analyze results to determine if the system is ready for Phase 5-6 or needs improvements.

**Estimated Time:**
- Quick validation: 30 seconds
- Full test suite: 30-60 minutes
- Analysis: 5 minutes
- Manual validation: 30 minutes

**Total: ~2 hours for complete validation**

**Next Command:** `npm run test:quick`
