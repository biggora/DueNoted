# Dockerfile

# 1. Base image
FROM node:22-alpine AS base
WORKDIR /app

# 2. Dependencies stage
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm install --omit=dev

# 3. Build stage
FROM base AS builder
ARG JWT_SECRET
ENV JWT_SECRET=$JWT_SECRET
COPY . .
# First, install all dependencies (including dev)
RUN npm install

ENV NODE_ENV production

# Generate declaration files and compile entities
# RUN npx tsc -p tsconfig.build.json && npx tsc-alias -p tsconfig.build.json
# Then, run build, which also runs migrate
# RUN npm run db:migrate
RUN npm run build

RUN npm exec -- mikro-orm database:create
RUN npm exec -- mikro-orm migration:fresh

# 4. Runner Stage
FROM base AS runner
LABEL authors="dv"

ENV NEXT_TELEMETRY_DISABLED 1

# Add a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy public folder
COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Create data directory for SQLite database
RUN mkdir -p /app/data
RUN chown nextjs:nodejs /app/data

# Create temp directory for MikroORM cache with proper permissions
RUN mkdir -p /app/temp /app/.cache
RUN chown -R nextjs:nodejs /app/temp /app/.cache

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy compiled entities
# COPY --from=builder --chown=nextjs:nodejs /app/dist/entities ./dist/entities
COPY --from=builder --chown=nextjs:nodejs /app/migrations ./migrations
COPY --from=builder --chown=nextjs:nodejs /app/src/seeders ./src/seeders
COPY --from=builder --chown=nextjs:nodejs /app/src/config ./src/config
COPY --from=builder --chown=nextjs:nodejs /app/src/types ./src/types
COPY --from=builder --chown=nextjs:nodejs /app/mikro-orm.config.ts ./mikro-orm.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/tsconfig.json ./tsconfig.json

USER nextjs

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"
ENV NODE_ENV production

# The standalone output creates a server.js file
CMD ["node", "server.js"]