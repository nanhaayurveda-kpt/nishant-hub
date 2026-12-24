#!/bin/bash
# Builds the site from Firestore and publishes it on Firebase Hosting
set -e
cd "$(dirname "$0")"
node fetch-chapters.js
npm run build
npx firebase-tools deploy --only hosting --project nishant-186d1
