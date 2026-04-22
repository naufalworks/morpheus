# Week 2 Benchmarks - Quick Start Guide

**Date:** 2026-04-22  
**Purpose:** Quick reference for running Week 2 integration benchmarks

---

## Quick Commands

### Run All Week 2 Benchmarks
```bash
cd /Users/azfar.naufal/Documents/flowhunter/morpheus
npm run bench:week2
```

### Run All Benchmarks (Week 1 + Week 2)
```bash
npm run bench:all
```

### Run Specific Test
```bash
npm test -- tests/benchmarks/Week2Integration.bench.ts -t "should process single element"
```

### Watch Mode (Development)
```bash
npm test -- tests/benchmarks/Week2Integration.bench.ts --watch
```

---

## Expected Results (Targets)

| Test | Target | Pass Criteria |
|------|--------|---------------|
| Single element end-to-end | <0.1ms | Green ✅ |
| Batch 1000 elements | <100ms | Green ✅ |
| Cache hit rate | >50% speedup | Green ✅ |
| Context detection | <0.2ms | Green ✅ |
| Throughput | >10,000/sec | Green ✅ |

---

## Interpreting Output

### Success Example
```
✓ should process single element end-to-end in <0.1ms (45ms)
  Single element end-to-end: 0.045ms
  CVL output: E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM
```

### Warning Example
```
✓ should process single element end-to-end in <0.1ms (95ms)
  Single element end-to-end: 0.095ms
  CVL output: E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM
```
⚠️ Close to limit - monitor for regressions

### Failure Example
```
✗ should process single element end-to-end in <0.1ms (125ms)
  Single element end-to-end: 0.125ms
  Expected: < 0.1
  Received: 0.125
```
❌ Performance regression - investigate

---

## Troubleshooting

### Tests Fail in jsdom
**Problem:** Benchmarks fail but code works in browser

**Solution:** jsdom is 2-3x slower than real browsers
- Relax targets for jsdom: <0.3ms instead of <0.1ms
- Run in real browser for accurate measurement
- Use jsdom for CI/CD with adjusted targets

### High Variance in Results
**Problem:** Results vary significantly between runs

**Solution:**
1. Close other applications
2. Run multiple iterations
3. Use median instead of average
4. Warm up before measurement

### Memory Test Fails
**Problem:** Memory test shows 0MB or fails

**Solution:** `performance.memory` requires Chrome flag
```bash
# Run Chrome with memory info enabled
chrome --enable-precise-memory-info
```

### Cache Not Working
**Problem:** Cache hit rate <50%

**Solution:**
1. Verify WeakMap usage in SceneGraphGenerator
2. Check element identity (not recreated)
3. Test with identical elements

---

## Performance Checklist

Before committing code, verify:

- [ ] All Week 2 benchmarks pass
- [ ] No regressions from Week 1 baseline
- [ ] Cache effectiveness >50%
- [ ] Memory usage reasonable
- [ ] Real browser testing done (if critical)

---

## Next Steps After Benchmarks

### If All Pass ✅
1. Document results in `WEEK_2_COMPLETE.md`
2. Update performance dashboard
3. Move to Week 3 (KB integration)

### If Some Fail ⚠️
1. Identify bottlenecks (SceneGraph vs CVL)
2. Profile with Chrome DevTools
3. Optimize and re-test
4. Document optimization decisions

### If Many Fail ❌
1. Review Week 1 baseline
2. Check for breaking changes
3. Consider architecture changes
4. Consult team before proceeding

---

## Real Browser Testing (Optional)

For production validation, test in real browser:

### Setup Playwright
```bash
npm install -D playwright
npx playwright install
```

### Create Browser Test
```typescript
// tests/benchmarks/Week2Integration.browser.ts
import { test, expect } from '@playwright/test';

test('Week 2 benchmarks in real browser', async ({ page }) => {
  await page.goto('http://localhost:3000/test.html');
  
  const result = await page.evaluate(() => {
    const generator = new SceneGraphGenerator();
    const encoder = new CVLEncoder();
    const element = document.querySelector('button');
    
    const start = performance.now();
    const sceneGraph = generator.generate(element);
    const cvl = encoder.encode(sceneGraph);
    const end = performance.now();
    
    return end - start;
  });
  
  expect(result).toBeLessThan(0.1);
});
```

### Run Browser Test
```bash
npx playwright test tests/benchmarks/Week2Integration.browser.ts
```

---

## Performance Monitoring

### Track Over Time
```bash
# Run benchmarks and save results
npm run bench:week2 > results/week2-$(date +%Y%m%d).log

# Compare with previous results
diff results/week2-20260415.log results/week2-20260422.log
```

### Automated Regression Detection
```bash
# Add to CI/CD pipeline
npm run bench:week2 || exit 1
```

---

## Contact

Questions or issues? Check:
- `docs/WEEK_2_BENCHMARKS.md` - Full documentation
- `tests/benchmarks/Week2Integration.bench.ts` - Test code
- `.claude/CLAUDE.md` - Project architecture
