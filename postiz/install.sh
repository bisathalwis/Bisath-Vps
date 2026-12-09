#!/usr/bin/env bash
# One-shot Postiz install for an Ubuntu/Debian VPS.
# Usage (as root or with sudo):  ./install.sh postiz.yourdomain.com
set -euo pipefail
cd "$(dirname "$0")"

DOMAIN="${1:-}"

# 1. Docker
if ! command -v docker >/dev/null 2>&1; then
  echo ">> Installing Docker"
  curl -fsSL https://get.docker.com | sh
fi
docker compose version >/dev/null

# 2. .env with generated secrets (kept if it already exists)
if [ ! -f .env ]; then
  [ -n "$DOMAIN" ] || { echo "Usage: $0 <domain>   (e.g. postiz.example.com)"; exit 1; }
  cp .env.example .env
  sed -i "s|^POSTIZ_DOMAIN=.*|POSTIZ_DOMAIN=${DOMAIN}|" .env
  for k in JWT_SECRET POSTGRES_PASSWORD TEMPORAL_DB_PASSWORD; do
    sed -i "s|^${k}=.*|${k}=$(openssl rand -hex 32)|" .env
  done
  chmod 600 .env
  echo ">> Created .env for ${DOMAIN}"
elif [ -n "$DOMAIN" ]; then
  sed -i "s|^POSTIZ_DOMAIN=.*|POSTIZ_DOMAIN=${DOMAIN}|" .env
fi

# 3. Firewall (only if ufw is active)
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp; ufw allow 443/tcp; ufw allow 443/udp
fi

# 4. Start
docker compose pull
docker compose up -d

DOMAIN="$(grep '^POSTIZ_DOMAIN=' .env | cut -d= -f2)"
echo
echo ">> Postiz is starting (first boot takes 1-3 minutes)."
echo "   Open https://${DOMAIN} and create your account,"
echo "   then set DISABLE_REGISTRATION=true in .env and run: docker compose up -d"
