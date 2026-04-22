# MORPHEUS Repository Restructuring Plan

**Date:** 2026-04-22  
**Estimated Time:** 6 hours  
**Priority:** HIGH

---

## Phase 1: Critical Cleanup (1 hour)

### Step 1.1: Move Test Files to Proper Location (15 min)

```bash
# Move test files from root to tests/
mv test-real-world.ts tests/integration/
mv test-quick-validation.ts tests/integration/
mv test-utils.ts tests/helpers/
mv test-config.ts tests/config/

# Move validation script
mv validate-accuracy-200.ts scripts/validation/
```

### Step 1.2: Move Script Files (15 min)

```bash
# Move analysis scripts
mv analyze-results.ts scripts/analysis/
mv generate-report.ts scripts/analysis/
mv quick-start-analysis.ts scripts/analysis/

# Move shell script
mv run-real-world-test.sh scripts/
```

### Step 1.3: Delete Temp Files (5 min)

```bash
# Delete temporary files
rm -f :memory:
rm -f KB_FIX_SUMMARY.txt
rm -f TEST_SETUP_SUMMARY.txt
```

### Step 1.4: Move Week Reports (10 min)

```bash
# Move week completion reports
mv WEEK_1_COMPLETE.md docs/week-1/
mv WEEK_2_BENCHMARKS_READY.md docs/week-2/
```

### Step 1.5: Update .gitignore (15 min)

```bash
cat >> .gitignore << 'EOF'

# Build artifacts
dist/
*.js
*.d.ts
!jest.config.js

# Data files (too large for git)
data/learned_patterns.json
data/learned_patterns.backup.json
data/training/

# Test results
test-results/
coverage/

# Temporary files
*.tmp
*.log
:memory:
*.txt

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db
EOF
```

---

## Phase 2: Documentation Consolidation (2 hours)

### Step 2.1: Create Main Documentation Files (45 min)

**Create docs/README.md:**
```markdown
# MORPHEUS Documentation

## Quick Links
- [Architecture](ARCHITECTURE.md) - System design and components
- [API Reference](API.md) - Public API documentation
- [Development Guide](DEVELOPMENT.md) - Setup and contributing
- [Getting Started](guides/getting-started.md) - Quick start guide

## Guides
- [CVL Tokens](guides/cvl-tokens.md) - Custom Visual Language
- [Scene Graphs](guides/scene-graphs.md) - Scene graph extraction
- [Knowledge Base](guides/knowledge-base.md) - Pattern storage

## Project History
- [Week 1 Summary](archive/week-1-summary.md)
- [Changelog](../CHANGELOG.md)
```

**Create docs/ARCHITECTURE.md:**
```markdown
# MORPHEUS Architecture

## Overview
Scene graph-based UI classification without screenshots.

## Components
1. SceneGraphGenerator - DOM → Scene Graph
2. CVLEncoder - Scene Graph → CVL Tokens
3. KnowledgeBase - Pattern Storage
4. PatternMatcher - Fuzzy Matching
5. ClaudeTeacher - Continuous Learning

## Data Flow
DOM → SceneGraph → CVL → KB → Match/Learn
```

**Create docs/API.md:**
```markdown
# MORPHEUS API Reference

## Core Classes

### Morpheus
Main classifier interface.

### SceneGraphGenerator
Extracts scene graphs from DOM elements.

### CVLEncoder
Encodes scene graphs to CVL token sequences.

### KnowledgeBase
Stores and retrieves learned patterns.
```

**Create docs/DEVELOPMENT.md:**
```markdown
# Development Guide

## Setup
\`\`\`bash
npm install
npm test
\`\`\`

## Testing
\`\`\`bash
npm test              # Run all tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
\`\`\`

## Scripts
See [scripts/README.md](../scripts/README.md)

## Contributing
See [CONTRIBUTING.md](../CONTRIBUTING.md)
```

### Step 2.2: Consolidate Week Reports (30 min)

```bash
# Create consolidated week summaries
cat > docs/archive/week-1-summary.md << 'EOF'
# Week 1 Summary

**Status:** Complete - 84.5% accuracy achieved

## Achievements
- Context detection implemented
- Context-aware text encoding
- Menu accuracy: 52% → 100%

## Details
See individual day reports in this directory.
EOF

# Move all week-specific files to archive
mv docs/week-1/*.md docs/archive/week-1/
mv docs/week-2/*.md docs/archive/week-2/
```

### Step 2.3: Create Documentation Index (15 min)

```bash
# Update docs/INDEX.md to be simpler
cat > docs/INDEX.md << 'EOF'
# Documentation Index

## Essential Reading
1. [README](README.md) - Start here
2. [Architecture](ARCHITECTURE.md) - System design
3. [API Reference](API.md) - Public API
4. [Development Guide](DEVELOPMENT.md) - Setup & contributing

## Guides
- [Getting Started](guides/getting-started.md)
- [CVL Tokens](guides/cvl-tokens.md)
- [Scene Graphs](guides/scene-graphs.md)

## Archive
Historical documents in [archive/](archive/)
EOF
```

### Step 2.4: Clean Up Redundant Docs (30 min)

```bash
# Move all completion reports to archive
mkdir -p docs/archive/completion-reports
mv docs/*_COMPLETE.md docs/archive/completion-reports/
mv docs/WEEK_*.md docs/archive/completion-reports/

# Move planning docs
mkdir -p docs/archive/planning
mv docs/planning/* docs/archive/planning/

# Move validation reports
mkdir -p docs/archive/validation
mv docs/validation/* docs/archive/validation/
```

---

## Phase 3: Professional Setup (2 hours)

### Step 3.1: Add LICENSE (10 min)

```bash
cat > LICENSE << 'EOF'
MIT License

Copyright (c) 2026 FlowMind Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
EOF
```

### Step 3.2: Add CONTRIBUTING.md (20 min)

```bash
cat > CONTRIBUTING.md << 'EOF'
# Contributing to MORPHEUS

## Getting Started

1. Fork the repository
2. Clone your fork
3. Install dependencies: `npm install`
4. Run tests: `npm test`

## Development Workflow

1. Create a feature branch
2. Make your changes
3. Add tests
4. Run tests: `npm test`
5. Commit with clear message
6. Push and create PR

## Code Style

- Use TypeScript
- Follow existing patterns
- Add JSDoc comments
- Keep functions under 50 lines
- Write tests for new features

## Testing

- Unit tests in `tests/unit/`
- Integration tests in `tests/integration/`
- Run `npm test` before committing

## Pull Request Process

1. Update documentation
2. Add tests
3. Ensure all tests pass
4. Update CHANGELOG.md
5. Request review

## Questions?

Open an issue or discussion.
EOF
```

### Step 3.3: Add Code Quality Tools (30 min)

**Create .prettierrc:**
```bash
cat > .prettierrc << 'EOF'
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false
}
EOF
```

**Create .eslintrc.js:**
```bash
cat > .eslintrc.js << 'EOF'
module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
  rules: {
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/explicit-function-return-type': 'off',
  },
};
EOF
```

**Create .editorconfig:**
```bash
cat > .editorconfig << 'EOF'
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
EOF
```

### Step 3.4: Add CI/CD (30 min)

```bash
mkdir -p .github/workflows

cat > .github/workflows/ci.yml << 'EOF'
name: CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
        
    - name: Install dependencies
      run: npm ci
      
    - name: Run tests
      run: npm test
      
    - name: Run linter
      run: npm run lint
      
    - name: Build
      run: npm run build
EOF
```

### Step 3.5: Create Examples (30 min)

```bash
mkdir -p examples

cat > examples/basic-usage.ts << 'EOF'
import { Morpheus } from '../src/core/Morpheus';

// Basic classification
const morpheus = new Morpheus();
const element = document.querySelector('button');
const result = await morpheus.classify(element);

console.log(result.label);      // 'login'
console.log(result.confidence); // 0.95
EOF

cat > examples/README.md << 'EOF'
# MORPHEUS Examples

## Basic Usage
See [basic-usage.ts](basic-usage.ts)

## Custom Vocabulary
See [custom-vocabulary.ts](custom-vocabulary.ts)

## Integration
See [integration.ts](integration.ts)
EOF
```

---

## Phase 4: Organization (1 hour)

### Step 4.1: Reorganize Scripts (20 min)

```bash
# Create script categories
mkdir -p scripts/{validation,bootstrap,analysis,maintenance}

# Move scripts to categories
mv scripts/weekly-validation.ts scripts/validation/
mv scripts/validate-cvl-tokens.ts scripts/validation/
mv scripts/validate-cvl-fixes.ts scripts/validation/

mv scripts/bootstrap-kb.ts scripts/bootstrap/
mv scripts/bootstrap-from-samples.ts scripts/bootstrap/

mv scripts/analyze-context-failures.ts scripts/analysis/
mv scripts/measure-accuracy.ts scripts/analysis/

mv scripts/fix-kb-patterns.ts scripts/maintenance/

# Create scripts README
cat > scripts/README.md << 'EOF'
# Scripts

## Validation
- `validation/weekly-validation.ts` - Run weekly validation
- `validation/validate-cvl-tokens.ts` - Validate CVL tokens

## Bootstrap
- `bootstrap/bootstrap-kb.ts` - Bootstrap knowledge base
- `bootstrap/bootstrap-from-samples.ts` - Bootstrap from samples

## Analysis
- `analysis/analyze-context-failures.ts` - Analyze context failures
- `analysis/measure-accuracy.ts` - Measure accuracy

## Maintenance
- `maintenance/fix-kb-patterns.ts` - Fix KB patterns
EOF
```

### Step 4.2: Reorganize Tests (20 min)

```bash
# Create test subdirectories
mkdir -p tests/unit/{core,learning,integration}
mkdir -p tests/integration/real-world
mkdir -p tests/fixtures/{scene-graphs,training-data}

# Move unit tests to categories
mv tests/unit/CVL*.test.ts tests/unit/core/
mv tests/unit/SceneGraph*.test.ts tests/unit/core/
mv tests/unit/Continuous*.test.ts tests/unit/learning/
mv tests/unit/Knowledge*.test.ts tests/unit/learning/

# Create tests README
cat > tests/README.md << 'EOF'
# Tests

## Structure
- `unit/` - Unit tests
- `integration/` - Integration tests
- `benchmarks/` - Performance benchmarks
- `helpers/` - Test utilities
- `fixtures/` - Test data

## Running Tests
\`\`\`bash
npm test              # All tests
npm run test:unit     # Unit tests only
npm run test:integration # Integration tests only
\`\`\`
EOF
```

### Step 4.3: Clean Data Directory (20 min)

```bash
# Create data subdirectories
mkdir -p data/{vocabularies,patterns,training}

# Move files
mv data/cvl_vocabulary.json data/vocabularies/cvl_v1.0.json

# Create data README
cat > data/README.md << 'EOF'
# Data Directory

## Structure
- `vocabularies/` - CVL token vocabularies
- `patterns/` - Learned patterns (gitignored)
- `training/` - Training data (gitignored)

## Files
- `vocabularies/cvl_v1.0.json` - CVL vocabulary v1.0

## Note
Large data files are gitignored. See `.gitignore`.
EOF

# Remove backup files
rm -f data/learned_patterns.backup.json
```

---

## Phase 5: Update Package.json (30 min)

### Step 5.1: Add Scripts

```json
{
  "scripts": {
    "build": "tsc",
    "test": "jest",
    "test:unit": "jest tests/unit",
    "test:integration": "jest tests/integration",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "lint": "eslint src tests --ext .ts",
    "lint:fix": "eslint src tests --ext .ts --fix",
    "format": "prettier --write \"src/**/*.ts\" \"tests/**/*.ts\"",
    "format:check": "prettier --check \"src/**/*.ts\" \"tests/**/*.ts\"",
    "validate": "npm run lint && npm run format:check && npm test",
    "prepublishOnly": "npm run validate && npm run build"
  }
}
```

### Step 5.2: Add Dev Dependencies

```bash
npm install --save-dev \
  @typescript-eslint/eslint-plugin \
  @typescript-eslint/parser \
  eslint \
  prettier \
  eslint-config-prettier
```

---

## Phase 6: Update README (30 min)

### Step 6.1: Create Professional README

```markdown
# MORPHEUS

Scene graph-based UI classification without screenshots.

## Features

- 🚀 Fast: 0.17ms average latency
- 🎯 Accurate: 84.5% classification accuracy
- 📦 Compact: 100x smaller than screenshots
- 🧠 Self-learning: Continuous learning from Claude
- 🔧 Framework-aware: Detects React, Vue, Angular

## Installation

\`\`\`bash
npm install morpheus
\`\`\`

## Quick Start

\`\`\`typescript
import { Morpheus } from 'morpheus';

const morpheus = new Morpheus();
const element = document.querySelector('button');
const result = await morpheus.classify(element);

console.log(result.label);      // 'login'
console.log(result.confidence); // 0.95
\`\`\`

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Development Guide](docs/DEVELOPMENT.md)

## Examples

See [examples/](examples/) directory.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT - see [LICENSE](LICENSE).
```

---

## Verification Checklist

After restructuring, verify:

```bash
# ✅ Root directory clean
ls -1 *.ts *.md | wc -l  # Should be < 5

# ✅ All tests pass
npm test

# ✅ Linting works
npm run lint

# ✅ Build works
npm run build

# ✅ Documentation accessible
ls docs/*.md  # Should see README, ARCHITECTURE, API, DEVELOPMENT

# ✅ Examples exist
ls examples/*.ts

# ✅ CI/CD configured
ls .github/workflows/

# ✅ License exists
cat LICENSE

# ✅ .gitignore updated
cat .gitignore | grep "dist/"
```

---

## Final Structure

```
morpheus/
├── .github/workflows/ci.yml
├── .gitignore
├── .prettierrc
├── .eslintrc.js
├── .editorconfig
├── src/
├── tests/
├── scripts/
├── examples/
├── docs/
├── data/
├── package.json
├── tsconfig.json
├── jest.config.js
├── README.md
├── LICENSE
├── CHANGELOG.md
├── CONTRIBUTING.md
└── SECURITY.md
```

---

## Execution Order

1. ✅ Phase 1: Critical Cleanup (1 hour)
2. ✅ Phase 2: Documentation (2 hours)
3. ✅ Phase 3: Professional Setup (2 hours)
4. ✅ Phase 4: Organization (1 hour)
5. ✅ Phase 5: Package.json (30 min)
6. ✅ Phase 6: README (30 min)

**Total:** 6 hours

---

## Next Steps After Restructuring

1. Commit all changes
2. Push to remote
3. Verify CI/CD passes
4. Update project documentation
5. Resume Week 2 development

---

**Ready to execute?** Start with Phase 1.
