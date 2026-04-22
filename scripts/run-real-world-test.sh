#!/bin/bash

# MORPHEUS Real-World Test Runner
# Quick start script for running real-world tests

set -e

echo "🚀 MORPHEUS Real-World Test Runner"
echo "=================================="
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if Playwright browsers are installed
if [ ! -d "$HOME/.cache/ms-playwright" ] && [ ! -d "$HOME/Library/Caches/ms-playwright" ]; then
    echo "🌐 Installing Playwright browsers..."
    npx playwright install chromium
fi

# Create test-results directory if it doesn't exist
mkdir -p test-results

echo ""
echo "✅ Setup complete!"
echo ""
echo "🧪 Running real-world tests..."
echo "   This will test MORPHEUS on 20+ websites"
echo "   Expected duration: 5-10 minutes"
echo ""

# Run the test
npm run test:real-world

echo ""
echo "✅ Test complete! Check test-results/ for detailed results."
