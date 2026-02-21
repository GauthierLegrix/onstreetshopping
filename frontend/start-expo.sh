#!/bin/bash
cd /app/frontend
# Try tunnel first, fallback to lan after 30 seconds
timeout 30 yarn expo start --tunnel --port 3000 || yarn expo start --lan --port 3000
