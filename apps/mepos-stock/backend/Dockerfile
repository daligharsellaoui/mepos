# ======================================================
# mePOS STOCK — Backend Dockerfile (Multi-stage)
# ======================================================
# This Dockerfile uses npm workspaces to resolve @mepos/*
# packages locally from packages/. Workspaces tell npm
# "these packages live here, don't check the registry."
#
# Build:
#   docker compose build backend
#   docker build -f apps/mepos-stock/backend/Dockerfile .

# ---- Build Stage ----
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root workspace configuration
COPY package.json package-lock.json ./

# Copy ALL workspace members (npm workspaces requires all members present)
COPY packages/ packages/
COPY apps/ apps/

# Install ALL workspace dependencies
# npm resolves @mepos/* from packages/ via workspace links
# External deps (express, bcryptjs, pg) installed in each workspace's node_modules
RUN --mount=type=cache,target=/root/.npm \
    npm install

# Build TypeScript using npm workspace command
# This avoids npx workspace resolution issues
WORKDIR /app
RUN npm run build -w apps/mepos-stock/backend

# ---- Production Stage ----
FROM node:20-alpine AS production

WORKDIR /app

# Install wget for health checks
RUN apk add --no-cache wget

# Create non-root user for security
RUN addgroup -S mepos && adduser -S mepos -G mepos

# Copy production artifacts from builder
# npm 12+ nests per-workspace deps (express, bcryptjs, pg) in
# each workspace's own node_modules. Root has @mepos/* symlinks.
# We need BOTH for runtime. Overlay them:

# 1. Backend's node_modules has express, bcryptjs, pg, etc.
COPY --from=builder /app/apps/mepos-stock/backend/node_modules ./node_modules

# 2. Root's node_modules has @mepos/* workspace symlinks
COPY --from=builder /app/node_modules ./node_modules

# Copy workspace packages (@mepos/* symlinks in node_modules point here)
# Without packages/, the symlinks would be broken at runtime
COPY --from=builder /app/packages ./packages

# Copy compiled backend output
COPY --from=builder /app/apps/mepos-stock/backend/dist ./dist
COPY --from=builder /app/apps/mepos-stock/backend/package.json ./package.json

# Create logs directory with proper permissions
RUN mkdir -p /app/logs && chown -R mepos:mepos /app

# Switch to non-root user
USER mepos

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/health || exit 1

CMD ["node", "dist/index.js"]
