#!/bin/sh
set -e

echo "🗄  Running database migrations..."
node node_modules/prisma/build/index.js migrate deploy --schema=./prisma/schema.prisma

# ── TLS certificate ────────────────────────────────────────────────────────────
# Stored in /data/certs so it survives container restarts without needing
# the user to re-accept the browser security warning every time.
mkdir -p /data/certs

if [ ! -f /data/certs/cert.pem ]; then
  echo "🔑  Generating self-signed TLS certificate..."

  # Build the Subject Alternative Name list.
  # Always include localhost; add the public host/IP if NEXT_PUBLIC_CDN_URL
  # is set so the browser can verify the cert matches the address being used.
  SAN="DNS:localhost,IP:127.0.0.1"

  if [ -n "$NEXT_PUBLIC_CDN_URL" ]; then
    # Strip scheme and port  →  e.g. "https://192.168.12.10:8082" → "192.168.12.10"
    PUB_HOST=$(echo "$NEXT_PUBLIC_CDN_URL" | sed 's|https\?://||' | cut -d':' -f1 | cut -d'/' -f1)
    if [ -n "$PUB_HOST" ] && [ "$PUB_HOST" != "localhost" ] && [ "$PUB_HOST" != "127.0.0.1" ]; then
      if echo "$PUB_HOST" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'; then
        SAN="${SAN},IP:${PUB_HOST}"
      else
        SAN="${SAN},DNS:${PUB_HOST}"
      fi
    fi
  fi

  openssl req -x509 -nodes -newkey rsa:2048 \
    -keyout /data/certs/privkey.pem \
    -out    /data/certs/cert.pem \
    -days   3650 \
    -subj   "/CN=localcdn/O=LocalCDN" \
    -addext "subjectAltName=${SAN}" \
    2>/dev/null

  echo "✅  Certificate ready  (SAN: ${SAN})"
fi

# ── Start servers ──────────────────────────────────────────────────────────────
# Next.js runs on an internal-only HTTP port; the HTTPS proxy is the public face.
echo "🚀  Starting Next.js on internal port 3001..."
PORT=3001 HOSTNAME=127.0.0.1 node server.js &

echo "🔒  Starting HTTPS proxy on port 3000..."
exec node https-proxy.js
