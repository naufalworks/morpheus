# Contributing to MORPHEUS

Thank you for your interest in contributing to MORPHEUS! This document provides guidelines for contributing to the project.

## Getting Started

### Prerequisites

- Node.js 20+
- npm 9+
- TypeScript 5.3+
- Git

### Setup

1. Fork the repository on Codeberg
2. Clone your fork:
   ```bash
   git clone https://codeberg.org/YOUR_USERNAME/morpheus.git
   cd morpheus
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run tests to verify setup:
   ```bash
   npm test
   ```

## Development Workflow

### 1. Create a Branch

```bash
git checkout -b feature/my-feature
# or
git checkout -b fix/my-bugfix
```

### 2. Make Changes

- Write code following our [code style](#code-style)
- Add tests for new features
- Update documentation as needed
- Keep commits focused and atomic

### 3. Test Your Changes

```bash
# Run all tests
npm test

# Run specific tests
npm test -- CVLEncoder.test.ts

# Run with coverage
npm run test:coverage

# Run linter
npm run lint

# Format code
npm run format
```

### 4. Commit Your Changes

Use clear, descriptive commit messages:

```bash
git commit -m "feat: add context-aware text encoding"
git commit -m "fix: resolve menu misclassification issue"
git commit -m "docs: update API reference"
```

**Commit Message Format:**
```
<type>: <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `refactor`: Code refactoring
- `test`: Test changes
- `chore`: Maintenance tasks
- `perf`: Performance improvements

### 5. Push and Create Pull Request

```bash
git push origin feature/my-feature
```

Then create a pull request on Codeberg with:
- Clear title describing the change
- Description of what changed and why
- Link to related issues (if any)
- Screenshots (if UI changes)

## Code Style

### TypeScript

- Use strict mode
- Prefer `interface` over `type` for objects
- Use explicit return types for public methods
- Avoid `any` (use `unknown` if needed)
- Use meaningful variable names

**Good:**
```typescript
interface User {
  id: string;
  name: string;
}

function getUser(id: string): User | null {
  // ...
}
```

**Bad:**
```typescript
function getUser(id: string) {
  // Missing return type
}
```

### Naming Conventions

- **Classes:** PascalCase (`SceneGraphGenerator`)
- **Functions:** camelCase (`generateSceneGraph`)
- **Constants:** UPPER_SNAKE_CASE (`MAX_TOKENS`)
- **Private methods:** prefix with underscore (`_extractGeometry`)
- **Interfaces:** PascalCase, no `I` prefix (`SceneGraph`, not `ISceneGraph`)

### File Organization

- One class per file
- File name matches class name
- Group related files in directories
- Keep files under 500 lines

### Comments

- Use JSDoc for public APIs
- Avoid obvious comments
- Explain WHY, not WHAT
- Keep comments up to date

**Good:**
```typescript
/**
 * Encodes a scene graph to CVL token sequence.
 * 
 * @param sceneGraph - Scene graph to encode
 * @param context - Optional context (domain, URL)
 * @returns CVL token sequence
 */
encode(sceneGraph: SceneGraph, context?: Context): CVLSequence {
  // Use containerType as fallback when keyword matching fails
  // This fixes menu misclassification (40% of errors in Week 1)
  const containerType = sceneGraph.structure.containerType;
  // ...
}
```

**Bad:**
```typescript
// Encode scene graph
encode(sceneGraph, context) {
  // Get container type
  const containerType = sceneGraph.structure.containerType;
  // ...
}
```

## Testing Guidelines

### Unit Tests

- Test one component in isolation
- Use mocks for dependencies
- Cover edge cases
- Keep tests focused and fast

```typescript
describe('CVLEncoder', () => {
  it('should encode button element', () => {
    const encoder = new CVLEncoder();
    const sceneGraph = createMockSceneGraph();
    const result = encoder.encode(sceneGraph);
    
    expect(result.raw).toContain('E.BTN');
  });
});
```

### Integration Tests

- Test multiple components together
- Use real data when possible
- Test realistic scenarios

### Test Coverage

- Aim for 80%+ code coverage
- Focus on critical paths
- Don't test for 100% coverage at the expense of quality

## Pull Request Process

### Before Submitting

1. ✅ All tests pass (`npm test`)
2. ✅ Code is formatted (`npm run format`)
3. ✅ No linting errors (`npm run lint`)
4. ✅ Documentation updated
5. ✅ CHANGELOG.md updated (if applicable)

### PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How was this tested?

## Checklist
- [ ] Tests pass
- [ ] Code formatted
- [ ] Documentation updated
- [ ] CHANGELOG updated
```

### Review Process

1. Maintainer reviews PR
2. Address feedback
3. Maintainer approves and merges
4. PR is merged to main

## Reporting Issues

### Bug Reports

Include:
- Clear title
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment (OS, Node version, etc.)
- Code samples (if applicable)

### Feature Requests

Include:
- Clear title
- Use case description
- Proposed solution
- Alternative solutions considered

## Code of Conduct

### Our Standards

- Be respectful and inclusive
- Welcome newcomers
- Accept constructive criticism
- Focus on what's best for the project

### Unacceptable Behavior

- Harassment or discrimination
- Trolling or insulting comments
- Personal or political attacks
- Publishing others' private information

## Questions?

- **Issues:** [Codeberg Issues](https://codeberg.org/keizer/morpheus/issues)
- **Discussions:** [Codeberg Discussions](https://codeberg.org/keizer/morpheus/discussions)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Recognition

Contributors will be recognized in:
- CHANGELOG.md
- README.md (for significant contributions)
- Git commit history

Thank you for contributing to MORPHEUS! 🎉
