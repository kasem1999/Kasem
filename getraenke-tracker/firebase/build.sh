#!/usr/bin/env bash
# Baut die Firebase-Version nach firebase/dist.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/firebase ] || npm ci --no-audit --no-fund --loglevel=error
rm -rf dist && mkdir dist
cp ../public/* dist/
cp store.js dist/store.js
SDK=''
for part in app auth firestore; do
  cp "node_modules/firebase/firebase-$part-compat.js" dist/
  SDK+="<script src=\"firebase-$part-compat.js\"></script>"
done
sed -i.bak "s#<script src=\"accounts.js\">#$SDK&#" dist/index.html && rm dist/index.html.bak
# Kennung aus dem Inhalt: Nur echte Änderungen lösen den Hinweis auf eine neue Version aus.
ID=$(cat dist/* | sha256sum | cut -c1-12)
NOW=$(date -u +%Y-%m-%dT%H:%M:%SZ)
echo "{\"id\":\"$ID\",\"date\":\"$NOW\"}" > dist/version.json
sed -i.bak "s#<meta name=\"viewport\"#<meta name=\"app-version\" content=\"$ID $NOW\">\n&#" dist/index.html && rm dist/index.html.bak
