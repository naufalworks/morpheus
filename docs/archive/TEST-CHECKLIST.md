# MORPHEUS Real-World Testing - Checklist

## Pre-Test Setup

- [ ] Dependencies installed (`npm install`)
- [ ] Playwright browsers installed (`npx playwright install chromium`)
- [ ] test-results/ directory exists (auto-created)
- [ ] Claude API accessible at http://localhost:20128

## Quick Validation (5 minutes)

- [ ] Run: `npm run test:quick`
- [ ] Verify: Scene graph generated
- [ ] Verify: CVL encoded
- [ ] Verify: Classification completed
- [ ] Verify: No errors

## First Full Test Run (10 minutes)

- [ ] Run: `npm run test:real-world`
- [ ] Monitor: Console progress
- [ ] Wait: 5-10 minutes for completion
- [ ] Check: test-results/ for JSON file
- [ ] Note: Timestamp of results file

## Results Analysis (5 minutes)

- [ ] Run: `npm run analyze test-results/real-world-*.json`
- [ ] Review: Overview metrics
- [ ] Review: Top labels
- [ ] Review: Sample validation (20 elements)
- [ ] Review: Low confidence elements
- [ ] Review: Recommendations

## Manual Validation (15 minutes)

- [ ] Open: Results JSON file
- [ ] Review: 50-100 random elements
- [ ] Mark: Each as correct/incorrect
- [ ] Calculate: Accuracy percentage
- [ ] Target: >95% accuracy

## Second Test Run (10 minutes)

- [ ] Run: `npm run test:real-world` again
- [ ] Compare: KB hit rate (should increase)
- [ ] Compare: Avg latency (should decrease)
- [ ] Compare: Patterns learned (should decrease)
- [ ] Compare: Cost (should decrease)

## Third Test Run (Optional, 10 minutes)

- [ ] Run: `npm run test:real-world` again
- [ ] Verify: KB hit rate >85%
- [ ] Verify: Avg latency <100ms
- [ ] Verify: Cost <$0.10

## Success Criteria

- [ ] Accuracy: >95%
- [ ] KB Hit Rate: >85% (by run 3)
- [ ] Avg Latency: <100ms (by run 3)
- [ ] Cost: <$0.10 per run (by run 3)
- [ ] No critical errors

## Integration Decision

If all success criteria met:
- [ ] Document final metrics
- [ ] Plan FlowMind integration
- [ ] Replace Moondream2 calls
- [ ] Deploy to production

## Troubleshooting

If issues occur:
- [ ] Check Claude API is running
- [ ] Check internet connection
- [ ] Review error logs in results JSON
- [ ] Check README-REAL-WORLD-TEST.md

## Files to Review

- [ ] QUICKSTART-REAL-WORLD-TEST.md - Quick start guide
- [ ] README-REAL-WORLD-TEST.md - Comprehensive guide
- [ ] REAL-WORLD-TEST-SUMMARY.md - Complete package overview
- [ ] test-results/*.json - Detailed results

## Commands Reference

```bash
# Quick validation
npm run test:quick

# Full test
npm run test:real-world

# Analyze results
npm run analyze test-results/real-world-2026-04-22T08-00-00-000Z.json

# Automated runner
./run-real-world-test.sh
```

## Expected Timeline

- Setup: 5 minutes
- Quick validation: 5 minutes
- First full test: 10 minutes
- Analysis: 5 minutes
- Manual validation: 15 minutes
- Second test: 10 minutes
- **Total: ~50 minutes**

## Next Steps After Testing

1. Document results in CLAUDE.md
2. Update Phase 1 status to complete
3. Plan Phase 2: Scene Graph Generator improvements
4. Consider FlowMind integration timeline

---

**Created:** 2026-04-22
**Status:** Ready to test
**Next Action:** Run `npm run test:quick`
