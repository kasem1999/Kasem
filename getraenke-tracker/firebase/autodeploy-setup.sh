#!/usr/bin/env bash
# Einmalig in der Cloud Shell ausführen: erlaubt GitHub Actions, die App zu veröffentlichen.
# Ohne gespeicherten Schlüssel (Workload Identity Federation), nur für dieses Repository und diesen Branch.
# Das Dienstkonto darf nur Hosting bearbeiten, nicht die Datenbank oder die Konten lesen.
# Rückgängig: gcloud iam service-accounts delete github-deploy@PROJEKT-ID.iam.gserviceaccount.com
set -euo pipefail
PROJECT="${1:-${DEVSHELL_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}}"
REPO_ID=1456879750   # kasem1999/Kasem
REF=refs/heads/claude/blissful-meitner-if5d9q
SA="github-deploy@$PROJECT.iam.gserviceaccount.com"
g() { gcloud --quiet --project "$PROJECT" "$@"; }
retry() { for i in 1 2 3 4 5 6; do "$@" >/dev/null && return 0; echo "  … noch einmal / محاولة أخرى"; sleep 10; done; return 1; }

echo "[1/4] Projekt: $PROJECT"
g services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com firebasehosting.googleapis.com
NUMBER=$(g projects describe "$PROJECT" --format='value(projectNumber)')

echo "[2/4] Dienstkonto / حساب النشر"
g iam service-accounts describe "$SA" >/dev/null 2>&1 || g iam service-accounts create github-deploy --display-name='GitHub: App veröffentlichen'
for role in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer roles/serviceusage.apiKeysViewer; do
  retry g projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role="$role" --condition=None
done

echo "[3/4] Vertrauen zu GitHub / الربط مع GitHub"
POOL=(--location=global --workload-identity-pool=github)
g iam workload-identity-pools describe github --location=global >/dev/null 2>&1 || g iam workload-identity-pools create github --location=global --display-name=GitHub
RULES=(--attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id'
  --attribute-condition="assertion.repository_id=='$REPO_ID' && assertion.ref=='$REF'")
if g iam workload-identity-pools providers describe github "${POOL[@]}" >/dev/null 2>&1; then
  g iam workload-identity-pools providers update-oidc github "${POOL[@]}" "${RULES[@]}"
else
  g iam workload-identity-pools providers create-oidc github "${POOL[@]}" "${RULES[@]}" --issuer-uri=https://token.actions.githubusercontent.com
fi

echo "[4/4] Freigabe / منح الإذن"
retry g iam service-accounts add-iam-policy-binding "$SA" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO_ID"
echo; echo "Fertig / تم. $PROJECT $NUMBER"
