#!/usr/bin/env bash

# HotelOps Platform - Cross-Platform Startup Script for macOS/Linux
# This is a wrapper that calls the Node.js startup script
# Works on macOS, Ubuntu, Debian, Fedora, CentOS, etc.

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

echo ""
echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   HotelOps Management Platform - Starting...               ║${NC}"
echo -e "${BLUE}║   Platform: $(uname -s | sed 's/^/                                   /;s/.\{43\}/&/') ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}ERROR: Node.js is not installed${NC}"
    echo ""
    echo "Please install Node.js 20+ from https://nodejs.org/"
    echo ""
    echo "Or use your package manager:"
    echo "  macOS:  brew install node"
    echo "  Ubuntu: sudo apt-get install nodejs npm"
    echo "  Fedora: sudo dnf install nodejs npm"
    echo ""
    exit 1
fi

# Show Node and npm versions
echo -e "${BLUE}Checking environment...${NC}"
NODE_VERSION=$(node --version)
NPM_VERSION=$(npm --version)
echo "  Node.js: $NODE_VERSION"
echo "  npm: $NPM_VERSION"
echo ""

# Run the Node.js startup script
echo -e "${BLUE}Starting HotelOps Platform...${NC}"
echo ""

# Make sure start.js is executable
chmod +x "$SCRIPT_DIR/start.js" 2>/dev/null || true

# Run the Node script
cd "$SCRIPT_DIR"
node start.js

# Capture exit code
EXIT_CODE=$?

if [ $EXIT_CODE -ne 0 ]; then
    echo ""
    echo -e "${RED}ERROR: Startup failed (exit code: $EXIT_CODE)${NC}"
    echo ""
    exit $EXIT_CODE
fi
