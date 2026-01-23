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
# Then, run build, which also runs migrate
# RUN npm run db:migrate
RUN npm run build


# 4. Runner stage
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

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"
ENV NODE_ENV production

# The standalone output creates a server.js file
CMD ["node", "server.js"]