#!/bin/bash
# scripts/cleanup-repository.sh
# Production Repository Cleanup Script
# Relocates discovery and development-phase diagnostics to a structured archive path

echo "=== Township Trader OS Repository Cleanup ==="

# Define Source and Target Directories
DISCOVERY_SRC="./scripts/discovery"
ARCHIVE_DEST="./scripts/archive/discovery"

# Create archive workspace destination if not exists
if [ ! -d "$ARCHIVE_DEST" ]; then
    echo "Creating archive directory path: $ARCHIVE_DEST"
    mkdir -p "$ARCHIVE_DEST"
fi

# Move scripts of discovery section to archive
if [ -d "$DISCOVERY_SRC" ]; then
    echo "Relocating discovery artifacts from $DISCOVERY_SRC to $ARCHIVE_DEST..."
    mv "$DISCOVERY_SRC"/* "$ARCHIVE_DEST/" 2>/dev/null
    
    # Check if empty now, and clean empty source folder
    if [ -z "$(ls -A "$DISCOVERY_SRC")" ]; then
        echo "Removing empty source directory: $DISCOVERY_SRC"
        rmdir "$DISCOVERY_SRC"
    fi
    echo "✔ Discovery scripts successfully archived."
else
    echo "ℹ Discovery source directory already cleaned or not present."
fi

echo "=== Cleanup Complete: Production Directory Active ==="
