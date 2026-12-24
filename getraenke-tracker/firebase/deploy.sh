#!/usr/bin/env bash
# Richtet das Firebase-Projekt ein und veröffentlicht die App. Gedacht für die Cloud Shell der Firebase-Konsole.
# Aufruf: bash deploy.sh [PROJEKT-ID]
set -euo pipefail
cd "$(dirname "$0")"
PROJECT="${1:-${DEVSHELL_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}}"
if [ -z "$PROJECT" ] || [ "$PROJECT" = "(unset)" ]; then read -rp 'Firebase-Projekt-ID / معرّف المشروع: ' PROJECT; fi
node -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 0 : 1)' || { echo "Node 22 oder neuer nötig, gefunden: $(node -v)"; exit 1; }
fb() { npx -y firebase-tools@16.0.1 "$@" --project "$PROJECT"; }

echo "[1/4] Projekt: $PROJECT"
bash build.sh
echo "[2/4] Anmeldung und Datenbank / تسجيل الدخول وقاعدة البيانات"
fb deploy --only auth,firestore --non-interactive
echo "[3/4] Webadresse / الرابط"
SITES=$(fb hosting:sites:list --json --non-interactive | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log((JSON.parse(s).result?.sites||[]).length))' || echo 0)
if [ "$SITES" = 0 ]; then fb hosting:sites:create "$PROJECT" --non-interactive; fi
APP=$(fb apps:list WEB --json --non-interactive | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).result[0].appId))')
fb apps:sdkconfig WEB "$APP" --json --non-interactive | node -e '
  let s = ""; process.stdin.on("data", d => s += d).on("end", () => {
    const c = JSON.parse(s).result.sdkConfig;
    if (!c?.apiKey || !c.projectId) throw new Error("Web-Konfiguration unvollständig");
    require("fs").writeFileSync("dist/firebase-config.json", JSON.stringify(c));
  });'
echo "[4/4] Veröffentlichen / النشر"
fb deploy --only hosting --non-interactive
echo; echo "Fertig / تم. Die Adresse steht oben hinter „Hosting URL“."
