# Scripts

Utility scripts for MORPHEUS development and maintenance.

## Categories

### Validation (`validation/`)
Scripts for validating accuracy and token quality.

- `weekly-validation.ts` - Run weekly validation checkpoint
- `validate-cvl-tokens.ts` - Validate CVL token quality
- `validate-cvl-fixes.ts` - Validate CVL encoding fixes

**Usage:**
```bash
ts-node scripts/validation/weekly-validation.ts 1
ts-node scripts/validation/validate-cvl-tokens.ts
```

### Bootstrap (`bootstrap/`)
Scripts for bootstrapping the knowledge base.

- `bootstrap-kb.ts` - Bootstrap KB from training data
- `bootstrap-from-samples.ts` - Bootstrap from sample files

**Usage:**
```bash
ts-node scripts/bootstrap/bootstrap-kb.ts
ts-node scripts/bootstrap/bootstrap-from-samples.ts
```

### Analysis (`analysis/`)
Scripts for analyzing results and generating reports.

- `analyze-results.ts` - Analyze classification results
- `generate-report.ts` - Generate validation reports
- `quick-start-analysis.ts` - Quick analysis of patterns
- `validate-accuracy-200.ts` - Validate on 200 samples

**Usage:**
```bash
ts-node scripts/analysis/analyze-results.ts
ts-node scripts/analysis/generate-report.ts
```

### Maintenance (`maintenance/`)
Scripts for maintaining the knowledge base.

- `fix-kb-patterns.ts` - Fix KB pattern issues
- `analyze-context-failures.ts` - Analyze context detection failures
- `measure-accuracy.ts` - Measure classification accuracy

**Usage:**
```bash
ts-node scripts/maintenance/fix-kb-patterns.ts
ts-node scripts/maintenance/analyze-context-failures.ts
```

## Running Scripts

All scripts use `ts-node` for execution:

```bash
ts-node scripts/<category>/<script-name>.ts
```

Or add to `package.json` scripts for convenience.
