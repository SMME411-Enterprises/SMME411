#!/bin/bash
# scripts/paperclip-setup.sh

echo "🔧 Installing Paperclip AI..."

# Step 1: Install Paperclip (using public npm registry)
npx --registry https://registry.npmjs.org paperclipai onboard --yes

# Step 2: Verify installation
npx paperclipai --version

# Step 3: Create Paperclip configuration directory
mkdir -p .paperclip
mkdir -p .paperclip/agents
mkdir -p .paperclip/prompts
mkdir -p .paperclip/tools

# Step 4: Initialize Paperclip project
npx paperclipai init --yes

echo "✅ Paperclip installed and initialized"
