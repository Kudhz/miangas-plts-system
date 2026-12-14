#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Miangas PLTS System 20KWP — One-Shot Deploy Script (Supabase + Vercel + GitHub)
# Jalankan di terminal yang sudah login `npx vercel login` & `npx supabase login`
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ORG_ID="${SUPABASE_ORG_ID:-jhoxuueqxipqqrimctmd}"
PROJECT_NAME="${SUPABASE_PROJECT_NAME:-miangas-plts-system}"
REGION="${SUPABASE_REGION:-ap-southeast-1}"
VERCEL_PROJECT="${VERCEL_PROJECT_NAME:-miangas-plts-system}"

echo "============================================================"
echo "  Miangas PLTS System 20KWP — Deploy Supabase + Vercel"
echo "============================================================"

# 1. Validasi file .env lokal (untuk mengambil kredensial DeyeCloud)
if [[ ! -f ".env" ]]; then
  echo "[ERROR] File .env tidak ditemukan di $ROOT_DIR"
  exit 1
fi

set -a
source .env
set +a

for var in DEYE_BASE_URL DEYE_APP_ID DEYE_APP_SECRET DEYE_EMAIL DEYE_PASSWORD; do
  if [[ -z "${!var:-}" ]]; then
    echo "[ERROR] Variabel $var kosong di .env"
    exit 1
  fi
done

# 2. Validasi sesi Vercel & Supabase CLI
echo ""
echo "[1/5] Mengecek sesi Vercel & Supabase CLI..."
npx vercel whoami >/dev/null
npx supabase projects list >/dev/null
echo "      ✓ Vercel CLI & Supabase CLI aktif."

# 3. Setup / Buat Project Supabase
echo ""
echo "[2/5] Menyiapkan project Supabase..."
PROJECT_REF="${SUPABASE_PROJECT_REF:-}"
DB_PASS="${SUPABASE_DB_PASSWORD:-}"

if [[ -z "$PROJECT_REF" ]]; then
  # Cek apakah project miangas-plts-system sudah pernah dibuat sebelumnya
  PROJECT_REF="$(npx supabase projects list --output json | node -e "
    const list = JSON.parse(require('fs').readFileSync(0,'utf8'));
    const found = list.find(p => p.name === process.argv[1]);
    if (found) process.stdout.write(found.id || found.ref || '');
  " "$PROJECT_NAME")"
fi

if [[ -z "$PROJECT_REF" ]]; then
  echo "      Membuat project Supabase baru: $PROJECT_NAME ($REGION)..."
  DB_PASS="$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 24)"
  if ! CREATE_OUT="$(npx supabase projects create "$PROJECT_NAME" --org-id "$ORG_ID" --region "$REGION" --db-password "$DB_PASS" --output json 2>&1)"; then
    echo ""
    echo "[GAGAL] Tidak dapat membuat project Supabase baru:"
    echo "$CREATE_OUT"
    echo ""
    echo "Jika terkena limit Free Plan (maks. 2 project aktif), jalankan ulang memakai project existing:"
    echo "  SUPABASE_PROJECT_REF=ppyzniwnautqnxzbnivg bash scripts/deploy-all.sh"
    exit 1
  fi
  PROJECT_REF="$(printf '%s' "$CREATE_OUT" | node -e "
    const raw = require('fs').readFileSync(0,'utf8');
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) {
      const obj = JSON.parse(m[0]);
      process.stdout.write(obj.id || obj.ref || '');
    }
  ")"
  echo "      ✓ Project baru dibuat (ref: $PROJECT_REF). Menunggu database siap (20 detik)..."
  sleep 20
else
  echo "      ✓ Menggunakan project Supabase ref: $PROJECT_REF"
fi

# 4. Push skema tabel plts_* ke Supabase
echo ""
echo "[3/5] Menerapkan skema database (plts_users, plts_tickets, plts_contacts, plts_audit_logs)..."
if [[ -n "$DB_PASS" ]]; then
  npx supabase link --project-ref "$PROJECT_REF" --password "$DB_PASS"
else
  echo "      (Jika diminta, masukkan Database Password project $PROJECT_REF)"
  npx supabase link --project-ref "$PROJECT_REF"
fi

npx supabase db push --yes
echo "      ✓ Skema Supabase berhasil diterapkan."

# Ambil SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY
SUPABASE_URL="https://${PROJECT_REF}.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="$(npx supabase projects api-keys --project-ref "$PROJECT_REF" --output json | node -e "
  const keys = JSON.parse(require('fs').readFileSync(0,'utf8'));
  const sr = keys.find(k => k.name === 'service_role');
  if (sr) process.stdout.write(sr.api_key || '');
")"

if [[ -z "$SUPABASE_SERVICE_ROLE_KEY" ]]; then
  echo "[ERROR] Gagal mengambil service_role key dari Supabase CLI."
  exit 1
fi
echo "      ✓ API key Supabase berhasil diambil."

# 5. Siapkan kredensial admin & AUTH_SECRET untuk Vercel
echo ""
echo "[4/5] Mengatur Environment Variables & Deploy ke Vercel..."
read -r -p "      Username admin login dashboard [admin]: " INPUT_ADMIN_USER
ADMIN_USERNAME="${INPUT_ADMIN_USER:-admin}"

read -r -s -p "      Password admin login dashboard [Enter = miangas2026]: " INPUT_ADMIN_PASS
echo ""
ADMIN_PASSWORD="${INPUT_ADMIN_PASS:-miangas2026}"

AUTH_SECRET="${AUTH_SECRET:-$(openssl rand -hex 32)}"
CACHE_TTL_SECONDS="${CACHE_TTL_SECONDS:-60}"

npx vercel link --yes --project "$VERCEL_PROJECT"

set_vercel_env() {
  local key="$1"
  local val="$2"
  npx vercel env rm "$key" production --yes >/dev/null 2>&1 || true
  printf '%s' "$val" | npx vercel env add "$key" production >/dev/null
}

set_vercel_env "DEYE_BASE_URL" "$DEYE_BASE_URL"
set_vercel_env "DEYE_APP_ID" "$DEYE_APP_ID"
set_vercel_env "DEYE_APP_SECRET" "$DEYE_APP_SECRET"
set_vercel_env "DEYE_EMAIL" "$DEYE_EMAIL"
set_vercel_env "DEYE_PASSWORD" "$DEYE_PASSWORD"
set_vercel_env "CACHE_TTL_SECONDS" "$CACHE_TTL_SECONDS"
set_vercel_env "AUTH_SECRET" "$AUTH_SECRET"
set_vercel_env "ADMIN_USERNAME" "$ADMIN_USERNAME"
set_vercel_env "ADMIN_PASSWORD" "$ADMIN_PASSWORD"
set_vercel_env "SUPABASE_URL" "$SUPABASE_URL"
set_vercel_env "SUPABASE_SERVICE_ROLE_KEY" "$SUPABASE_SERVICE_ROLE_KEY"
echo "      ✓ 11 Environment Variables terpasang di Vercel Production."

echo ""
echo "[5/5] Deploying ke Vercel Production..."
DEPLOY_URL="$(npx vercel --prod --yes | tail -n 1)"
echo ""
echo "============================================================"
echo "  DEPLOY SELESAI!"
echo "  URL Production : $DEPLOY_URL"
echo "  Supabase Ref   : $PROJECT_REF ($SUPABASE_URL)"
echo "  Login Admin    : $ADMIN_USERNAME"
echo "============================================================"
echo ""
echo "Verifikasi health check:"
curl -sS "${DEPLOY_URL}/api/status" | head -c 300 || true
echo ""
