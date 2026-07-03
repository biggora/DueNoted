# Dockerfile
# Multi-stage build for DueNoted with support for SQLite, PostgreSQL, and MySQL

# 1. Base image
FROM node:22-alpine AS base

# Enable pnpm via corepack (bundled with Node 22).
# PNPM_HOME/store is used as the content-addressable store and cache target.
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# Install dependencies only when needed
FROM base AS deps
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

# Install dependencies based on the pnpm lockfile
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Set build-time environment variables
ENV NEXT_TELEMETRY_DISABLED=1
# Provide a dummy JWT_SECRET for build time (will be overridden at runtime)
ENV JWT_SECRET=build-time-fallback-do-not-use-in-production

RUN pnpm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/public ./public

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# Create data directory for SQLite (if used)
RUN mkdir -p /app/data && chown -R node:node /app/data

# Use existing node user (UID 1000) from base image
USER node

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Add runtime validation that JWT_SECRET is set
CMD ["sh", "-c", "if [ -z \"$JWT_SECRET\" ]; then echo 'Error: JWT_SECRET environment variable is required' && exit 1; fi && node server.js"]
