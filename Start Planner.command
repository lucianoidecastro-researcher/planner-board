#!/bin/zsh
# Double-click to open the planner on this Mac.
cd "$(dirname "$0")"
(sleep 1; tools/open.sh) &
exec python3 tools/server.py
