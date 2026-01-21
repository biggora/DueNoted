# Dockerfile

# 1. Base image
FROM node:20-alpine AS base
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
RUN npm run db:migrate
RUN npm run build


# 4. Runner stage
FROM base AS runner
LABEL authors="dv"

# Copy production dependencies
COPY --from=deps /app/node_modules /app/node_modules
COPY --from=builder /app/package.json /app/package.json

# Copy standalone output
COPY --from=builder /app/.next/standalone /app/
COPY --from=builder /app/.next/static /app/.next/static

# Copy public folder
COPY --from=builder /app/public /app/public

# Add a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Run as non-root user
USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

# The standalone output creates a server.js file
CMD ["node", "server.js"]