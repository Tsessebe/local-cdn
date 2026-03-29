# syntax=docker/dockerfile:1
FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat

# ── deps ──────────────────────────────────────────────────────────────────────
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
COPY prisma ./prisma/
RUN npm ci

# ── builder ───────────────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build Next.js in standalone mode
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ── runner ────────────────────────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# OpenSSL is required by Prisma to detect the correct query-engine binary.
# Without it Prisma warns, defaults to openssl-1.1.x, then tries to write
# a fresh binary — which fails if the directory is root-owned.
RUN apk add --no-cache openssl

RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# Copy standalone output
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Copy Prisma files needed at runtime
COPY --from=builder /app/node_modules/.prisma  ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma  ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma   ./node_modules/prisma
COPY --from=builder /app/prisma ./prisma

# Give the nextjs user write access to Prisma engine directories so that
# Prisma can cache / verify its query-engine binary at startup.
RUN chown -R nextjs:nodejs /app/node_modules/.prisma \
 && chown -R nextjs:nodejs /app/node_modules/@prisma \
 && chown -R nextjs:nodejs /app/node_modules/prisma

# Entrypoint script + HTTPS proxy
COPY docker-entrypoint.sh ./docker-entrypoint.sh
COPY https-proxy.js       ./https-proxy.js
RUN chmod +x ./docker-entrypoint.sh

# Uploads volume
RUN mkdir -p /data/uploads && chown -R nextjs:nodejs /data
VOLUME ["/data"]

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV DATABASE_URL="file:/data/localcdn.db"
ENV UPLOADS_DIR="/data/uploads"
# Internal HTTP port for Next.js (HTTPS proxy listens on PORT=3000)
ENV NEXT_HTTP_PORT=3001
# TLS certificate directory — persisted in the data volume
ENV CERT_DIR="/data/certs"

ENTRYPOINT ["./docker-entrypoint.sh"]
