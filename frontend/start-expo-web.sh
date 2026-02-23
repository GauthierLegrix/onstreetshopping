#!/bin/bash
cd /app/frontend
export CI=true
export EXPO_DEVTOOLS_LISTEN_ADDRESS="0.0.0.0"
export REACT_NATIVE_PACKAGER_HOSTNAME="0.0.0.0"
yarn expo start --web --port 3000
