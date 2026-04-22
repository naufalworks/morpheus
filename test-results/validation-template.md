# Manual Validation Template

**Test Run:** [YYYY-MM-DD HH:MM:SS]  
**Reviewer:** [Your Name]  
**Date:** [Review Date]

## Summary

- Total Failed Tests: [X]
- Tests Reviewed: [X]
- Valid Failures: [X] (MORPHEUS was wrong)
- Invalid Failures: [X] (Expected label was wrong)
- Site Changes: [X] (Website changed since test config)

## Failed Tests Review

### Test 1: [Site Name] - [Element Type]

**Details:**
- Site: [Site Name]
- Category: [Category]
- Element Type: [Element Type]
- Selector: `[CSS Selector]`
- Expected Label: `[expected_label]`
- Actual Label: `[actual_label]`
- Confidence: [0.XX]
- Source: [kb/claude]

**Manual Review:**
- [ ] Element exists on page
- [ ] Selector is correct
- [ ] Expected label is accurate
- [ ] Actual label is reasonable

**Verdict:**
- [ ] Valid Failure (MORPHEUS wrong)
- [ ] Invalid Failure (Expected label wrong)
- [ ] Site Changed (Update test config)
- [ ] Selector Issue (Update selector)

**Notes:**
[Add any observations, screenshots, or recommendations]

**Action Items:**
- [ ] Update expected label
- [ ] Update selector
- [ ] Add to training data
- [ ] Report bug

---

### Test 2: [Site Name] - [Element Type]

**Details:**
- Site: [Site Name]
- Category: [Category]
- Element Type: [Element Type]
- Selector: `[CSS Selector]`
- Expected Label: `[expected_label]`
- Actual Label: `[actual_label]`
- Confidence: [0.XX]
- Source: [kb/claude]

**Manual Review:**
- [ ] Element exists on page
- [ ] Selector is correct
- [ ] Expected label is accurate
- [ ] Actual label is reasonable

**Verdict:**
- [ ] Valid Failure (MORPHEUS wrong)
- [ ] Invalid Failure (Expected label wrong)
- [ ] Site Changed (Update test config)
- [ ] Selector Issue (Update selector)

**Notes:**
[Add any observations, screenshots, or recommendations]

**Action Items:**
- [ ] Update expected label
- [ ] Update selector
- [ ] Add to training data
- [ ] Report bug

---

## Patterns Identified

### Common Failure Modes

1. **[Pattern Name]**
   - Frequency: [X tests]
   - Description: [What's happening]
   - Root Cause: [Why it's failing]
   - Recommendation: [How to fix]

2. **[Pattern Name]**
   - Frequency: [X tests]
   - Description: [What's happening]
   - Root Cause: [Why it's failing]
   - Recommendation: [How to fix]

### Site-Specific Issues

1. **[Site Name]**
   - Issue: [Description]
   - Impact: [X tests affected]
   - Recommendation: [Update config/selector/expected label]

2. **[Site Name]**
   - Issue: [Description]
   - Impact: [X tests affected]
   - Recommendation: [Update config/selector/expected label]

### Element Type Issues

1. **[Element Type]**
   - Accuracy: [X%]
   - Common Errors: [Description]
   - Recommendation: [Improve training/CVL tokens/etc]

2. **[Element Type]**
   - Accuracy: [X%]
   - Common Errors: [Description]
   - Recommendation: [Improve training/CVL tokens/etc]

## Recommendations

### Immediate Actions

1. [Action item with priority]
2. [Action item with priority]
3. [Action item with priority]

### Long-term Improvements

1. [Improvement suggestion]
2. [Improvement suggestion]
3. [Improvement suggestion]

### Test Config Updates

```typescript
// Suggested updates to test-config.ts

// Update selector for [Site Name]
{
  name: '[Site Name]',
  selectors: {
    [elementType]: '[new-selector]', // Changed from [old-selector]
  }
}

// Update expected label for [Site Name]
{
  expectedElements: [
    {
      type: '[type]',
      expectedLabel: '[new-label]', // Changed from [old-label]
    }
  ]
}
```

## Conclusion

**Overall Assessment:**
[Summary of findings and overall quality of MORPHEUS performance]

**Confidence in Results:**
- [ ] High (Most failures are valid MORPHEUS errors)
- [ ] Medium (Mix of MORPHEUS errors and test config issues)
- [ ] Low (Most failures are test config issues)

**Next Steps:**
1. [Priority 1 action]
2. [Priority 2 action]
3. [Priority 3 action]

**Reviewer Signature:** [Name]  
**Date:** [Date]
