#!/bin/bash
# scripts/deploy-agency-prompts.sh

echo "📝 Deploying Agency-in-a-BOX prompts..."

# Create directory structure
mkdir -p Agency-in-a-BOX/agents/marketing
mkdir -p Agency-in-a-BOX/agents/research
mkdir -p Agency-in-p-BOX/agents/strategy
mkdir -p Agency-in-a-BOX/agents/content
mkdir -p Agency-in-a-BOX/agents/intelligence

# Copy prompt files
cp prompts/blog-writer.md Agency-in-a-BOX/agents/marketing/ 2>/dev/null || true
cp prompts/social-media.md Agency-in-a-BOX/agents/marketing/ 2>/dev/null || true
cp prompts/market-research.md Agency-in-a-BOX/agents/research/ 2>/dev/null || true
cp prompts/growth-strategy.md Agency-in-a-BOX/agents/strategy/ 2>/dev/null || true
cp prompts/success-story.md Agency-in-a-BOX/agents/content/ 2>/dev/null || true

echo "✅ Prompts deployed to Agency-in-a-BOX"
