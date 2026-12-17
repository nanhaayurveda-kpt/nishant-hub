#!/bin/bash
cd "$(dirname "$0")"
mkdir -p backup
api=https://www.nishantsoftwares.in/server/nishant_api
curl -s "$api/chapters" |
grep -oE '"slug": *"[^"]+"' | cut -d'"' -f4 |
while read -r s; do
  curl -s "$api/chapter?slug=$s" -o "backup/$s.json"
done
git add backup backup.sh
git commit -m "chapters backup" && git push
