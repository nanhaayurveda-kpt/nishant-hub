#!/bin/bash
# Builds the site, bumps the client version, deploys to Development,
# then asks whether to commit and push to GitHub.
set -e
cd "$(dirname "$0")"

# Never commit the password file
if ! git check-ignore -q functions/nishant_api/catalyst-config.json; then
  echo "रुको: catalyst-config.json .gitignore में नहीं है।"
  exit 1
fi
bash backup.sh || echo "backup: कुछ नया नहीं, या push नहीं हुआ"
npm run build
find client -mindepth 1 ! -name client-package.json -delete
cp -r out/. client/
find client -name '*.txt' ! -name robots.txt ! -name ads.txt -delete

# Bump the last number of the client version
NEW_VERSION=$(node -e "
const fs = require('fs');
const p = 'client/client-package.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
const v = j.version.split('.');
v[2] = Number(v[2]) + 1;
j.version = v.join('.');
fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n');
console.log(j.version);
")
echo "नया version: $NEW_VERSION"

catalyst deploy --only client

echo ""
read -p "GitHub पर कमिट और पुश करें? (y/n) " ANSWER
if [ "$ANSWER" = "y" ]; then
  git add .
  git commit -m "site update $NEW_VERSION"
  git push
  echo "GitHub पर पहुँच गया।"
else
  echo "कमिट नहीं किया। बाद में करना न भूलना।"
fi

echo ""
echo "अब Development के पते पर जाँचो। ठीक हो तो Production में भेजो।"
