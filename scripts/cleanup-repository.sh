#!/usr/bin/env bash
# scripts/cleanup-repository.sh - WITH SAFEGUARDS

set -euo pipefail
cd "$(dirname "$0")/.."

# Verify we're in the right directory
if [ ! -f "package.json" ]; then
  echo "❌ Error: Must be run from project root"
  exit 1
fi

# Confirm action before destructive operations
read -p "⚠️ This will remove old backup files. Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Operation cancelled"
  exit 0
fi

# Safe cleanup
find . -name "*.backup" -type f -delete
echo "✅ Cleanup completed"
