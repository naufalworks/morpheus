# Weekly Validation System

Automated weekly validation checkpoint system to track MORPHEUS accuracy improvements during the 6-8 week deep fix phase.

---

## Quick Start

### Run Weekly Validation

```bash
# Week 1 (baseline)
npm run validate:weekly 1

# Week 2
npm run validate:weekly 2

# And so on...
```

### View Dashboard

```bash
cat docs/VALIDATION_DASHBOARD.md
```

---

## Overview

The weekly validation system provides:

1. **Automated validation** - 200-sample stratified validation
2. **Comprehensive metrics** - Accuracy, context usage, KB quality, performance
3. **Progress tracking** - Week-over-week comparison
4. **Alert system** - Automatic alerts for issues
5. **Dashboard** - Visual progress tracking

---

## What Gets Tracked

### Accuracy Metrics
- Overall accuracy (target: 92%+)
- Login button accuracy (target: 90%+)
- Signup button accuracy (target: 90%+)
- Button accuracy (target: 85%+)
- Footer link accuracy
- Navigation link accuracy

### Context Usage
- X.FTR usage in footer links (target: 80%+)
- X.HDR usage in header elements (target: 80%+)
- X.NAV usage in navigation links (target: 80%+)

### KB Quality
- Pattern count (growth over time)
- Average confidence (target: 0.85+)
- Conflict count (target: <10)

### Performance
- Average latency (target: <1ms)
- KB hit rate (target: 90%+)

---

## Weekly Targets

| Week | Target | Focus Area |
|------|--------|------------|
| 1 | 83% | Baseline establishment |
| 2 | 85% | SceneGraphGenerator fixes |
| 3 | 88% | KB bootstrap |
| 4 | 90% | KB expansion |
| 5 | 91% | Pattern matching improvements |
| 6 | 92% | Refinement |
| 7 | 93% | Buffer for fixes |
| 8 | 94% | Buffer for fixes |

---

## Output Files

### Metrics Summary
**Location:** `test-results/weekly/week-N-metrics.json`

Contains:
- All accuracy metrics
- Context usage metrics
- KB quality metrics
- Performance metrics
- Error breakdown
- Progress indicators

### Detailed Results
**Location:** `test-results/weekly/week-N-results.json`

Contains:
- Individual sample results
- Predicted vs expected labels
- CVL sequences
- Confidence scores
- Latency measurements

### Dashboard
**Location:** `docs/VALIDATION_DASHBOARD.md`

Contains:
- Weekly progress table
- Current status summary
- Accuracy trend chart
- Top errors
- Recommendations
- Next steps

---

## Alert System

### Critical Alerts (🚨)

**Accuracy Drop:**
- Trigger: Current accuracy < previous accuracy
- Action: Immediate investigation required

**Major Gap from Target:**
- Trigger: Gap > 5% from weekly target
- Action: Reassess approach

### Warning Alerts (⚠️)

**Behind Target:**
- Trigger: Gap > 2% from weekly target
- Action: Accelerate improvements

**Context Usage Not Improving:**
- Trigger: X.FTR usage ≤ previous week AND < 80%
- Action: Fix SceneGraphGenerator

**KB Quality Degrading:**
- Trigger: Avg confidence drops > 0.05
- Action: Review recent patterns

**Conflict Increase:**
- Trigger: Conflicts > 1.5x previous week
- Action: Resolve conflicts

---

## Console Output Example

```
================================================================================
MORPHEUS Weekly Validation - Week 2
================================================================================

Date: 2026-04-29
Target: 85.0%
Status: ✅ ON TRACK

OVERALL ACCURACY
--------------------------------------------------------------------------------
Current:  86.5% (173/200)
Previous: 83.0% ↑ 3.5%

LABEL-SPECIFIC ACCURACY
--------------------------------------------------------------------------------
Login:           92.0% (target: 90%)
Signup:          88.0% (target: 90%)
Buttons:         87.5% (target: 85%)
Footer Links:    78.0%
Nav Links:       91.0%

CONTEXT TOKEN USAGE
--------------------------------------------------------------------------------
X.FTR (footer):  82.0% (target: 80%)
X.HDR (header):  85.0% (target: 80%)
X.NAV (nav):     88.0% (target: 80%)

KNOWLEDGE BASE QUALITY
--------------------------------------------------------------------------------
Patterns:        1,850
Avg Confidence:  0.87
Conflicts:       5

PERFORMANCE
--------------------------------------------------------------------------------
Avg Latency:     0.45ms
KB Hit Rate:     92.0%

TOP ERRORS
--------------------------------------------------------------------------------
footer_link → navigation_link: 8
close_button → other: 4
navigation_link → login_button: 3
menu_icon → other: 2
search_input → text_input: 2

================================================================================
```

---

## Remediation Strategies

### If Accuracy Drops

1. Review recent code changes
2. Check KB pattern updates
3. Rollback if necessary
4. Add regression tests

### If Behind Target

1. Analyze top error patterns
2. Focus on high-impact fixes
3. Add targeted training examples
4. Accelerate improvements

### If Context Usage Low

1. Fix SceneGraphGenerator context detection
2. Improve parent element analysis
3. Add context inference rules
4. Validate on problematic samples

### If KB Quality Degrading

1. Review recent pattern additions
2. Resolve pattern conflicts
3. Remove low-quality patterns
4. Improve validation rules

---

## Timeline

**Start:** 2026-04-22 (Week 1)  
**End:** 2026-06-10 (Week 8)  
**Validation Day:** Every Monday  
**Duration:** 6-8 weeks

**Schedule:**
- Week 1: Apr 22 (Baseline)
- Week 2: Apr 29 (SceneGraphGenerator fixes)
- Week 3: May 6 (KB bootstrap)
- Week 4: May 13 (KB expansion)
- Week 5: May 20 (Pattern matching)
- Week 6: May 27 (Refinement)
- Week 7: Jun 3 (Buffer)
- Week 8: Jun 10 (Buffer)

---

## Files

### Scripts
- `scripts/weekly-validation.ts` - Main validation script

### Documentation
- `docs/WEEKLY_VALIDATION_PLAN.md` - Detailed plan
- `docs/VALIDATION_DASHBOARD.md` - Progress dashboard
- `test-results/weekly/README.md` - This file

### Results
- `test-results/weekly/week-N-metrics.json` - Metrics per week
- `test-results/weekly/week-N-results.json` - Detailed results per week

---

## Technical Details

### Sample Selection

**Stratified Random Sampling:**
- 200 samples per validation
- Proportional representation by label
- Random selection within each label group

### Validation Process

1. Load 200 stratified samples
2. Generate scene graphs
3. Encode CVL sequences
4. Classify using KB
5. Compare predicted vs expected
6. Calculate metrics
7. Generate alerts
8. Update dashboard
9. Save results

### Runtime

- Total: <5 minutes
- Sample loading: <1 second
- Classification: ~4 minutes (200 samples × ~1ms each)
- Metrics calculation: <1 second
- Report generation: <1 second

---

## Success Criteria

### Per-Week Success

**Minimum:**
- Accuracy ≥ weekly target - 2%
- No accuracy regression
- Context usage improving (if below 80%)
- KB quality stable or improving

**Ideal:**
- Accuracy ≥ weekly target
- Accuracy improvement from previous week
- Context usage ≥ 80%
- KB quality improving

### Overall Success (Week 6+)

**Production Ready:**
- Overall accuracy: ≥92%
- Login accuracy: ≥90%
- Signup accuracy: ≥90%
- Button accuracy: ≥85%
- Context usage: ≥80%
- KB quality: Avg confidence ≥0.85, conflicts <10
- Performance: Avg latency <1ms, KB hit rate ≥90%

---

## Troubleshooting

### Validation Fails to Run

**Issue:** Script errors or crashes

**Solutions:**
1. Check training data exists: `data/training_samples.jsonl`
2. Verify KB file exists: `data/learned_patterns.json`
3. Check TypeScript compilation: `npm run build`
4. Review error messages

### Low Accuracy

**Issue:** Accuracy below target

**Solutions:**
1. Review top error patterns
2. Add more training examples
3. Improve pattern matching
4. Fix SceneGraphGenerator issues

### Context Usage Low

**Issue:** X.FTR, X.HDR, X.NAV usage below 80%

**Solutions:**
1. Fix parent element detection
2. Add context inference rules
3. Test on footer/header/nav elements
4. Update KB patterns

### KB Quality Issues

**Issue:** Low confidence or high conflicts

**Solutions:**
1. Review recent pattern additions
2. Resolve conflicts
3. Remove low-quality patterns
4. Improve pattern validation

---

## Best Practices

1. **Run weekly** - Every Monday, same time
2. **Review immediately** - Check results right after validation
3. **Act on alerts** - Address issues within 24 hours
4. **Track progress** - Monitor dashboard regularly
5. **Document changes** - Note what was fixed each week
6. **Communicate** - Share results with team

---

## Support

For questions or issues:
1. Review `docs/WEEKLY_VALIDATION_PLAN.md`
2. Check console output for detailed errors
3. Review `test-results/weekly/` for historical data
4. Contact MORPHEUS team

---

**Last Updated:** 2026-04-22  
**Version:** 1.0
