#!/usr/bin/env bash
# In der Cloud Shell ausführen: veröffentlicht die Zugriffsregeln mit Mengengrenzen
# und nimmt das App-Konto der Person, die die App betreibt, davon aus.
# Aufruf: bash limits-setup.sh [PROJEKT-ID]
set -euo pipefail
cd "$(dirname "$0")"
PROJECT="${1:-${DEVSHELL_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}}"

echo "[1/2] Regeln veröffentlichen / نشر قواعد الحماية"
npx -y firebase-tools@16.0.1 deploy --only firestore:rules --non-interactive --project "$PROJECT"

echo "[2/2] Ausnahme für Ihr Konto / استثناء حسابك"
ME=$(gcloud config get-value account 2>/dev/null || true)
read -rp "E-Mail Ihres Kontos IN DER APP / إيميل حسابك داخل التطبيق [Enter = $ME]: " EMAIL
EMAIL="${EMAIL:-$ME}"
export PROJECT EMAIL TOKEN="$(gcloud auth print-access-token)"
node --input-type=module -e '
  const { PROJECT, EMAIL, TOKEN } = process.env;
  const call = async (method, url, body) => {
    const r = await fetch(url, { method, body: JSON.stringify(body), headers: { Authorization: `Bearer ${TOKEN}`, "x-goog-user-project": PROJECT, "Content-Type": "application/json" } });
    const j = await r.json();
    if (!r.ok) throw new Error(`${r.status} ${j.error?.message ?? ""}`);
    return j;
  };
  const auth = process.env.AUTH_URL ?? "https://identitytoolkit.googleapis.com", store = process.env.STORE_URL ?? "https://firestore.googleapis.com";
  const { users = [] } = await call("POST", `${auth}/v1/projects/${PROJECT}/accounts:lookup`, { email: [EMAIL.trim().toLowerCase()] });
  if (!users.length) {
    console.log("\nKein App-Konto mit dieser E-Mail. Erst in der App registrieren, dann erneut starten.");
    console.log("لا يوجد حساب بهذا الإيميل في التطبيق. أنشئ حسابك أولاً ثم أعد تشغيل السطر.");
    process.exit(2);
  }
  const u = users[0];
  await call("PATCH", `${store}/v1/projects/${PROJECT}/databases/(default)/documents/unlimited/${u.localId}`, { fields: {} });
  console.log(`\nFertig / تم. Ohne Grenze / بلا حد: ${u.email} (${new Date(+u.createdAt).toLocaleString("de-DE")})`);
'
