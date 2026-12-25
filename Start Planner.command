#!/bin/zsh
# Double-click to open the planner on this Mac.
cd "$(dirname "$0")"
(sleep 1; open http://localhost:8792) &
exec python3 tools/server.py
