#!/bin/bash

# Quick script to open Wave Terminal workspace in Cursor

echo "🌊 Opening Wave Terminal workspace in Cursor..."
echo ""
echo "Location: ~/learn/wave"
echo "Theme system: frontend/app/theme/"
echo ""
echo "📋 Quick checks:"
echo "   - Critical fixes: /tmp/QUICK_ACTION_PLAN.md"
echo "   - Full plan: /tmp/WAVE_TERMINAL_DEV_PLAN.md"
echo ""

cd ~/learn/wave && cursor .
