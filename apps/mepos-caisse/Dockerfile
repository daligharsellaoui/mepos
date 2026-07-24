# ======================================================
# mePOS CAISSE — Dockerfile (Vue 3 + Vite)
# ======================================================
# Build from the monorepo root:
#   docker build -f apps/mepos-caisse/Dockerfile .
#
# This Dockerfile is workspace-aware: npm ci resolves
# @mepos/* packages from packages/ via npm workspaces.

# ---- Build Stage ----
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root workspace configuration
COPY package.json package-lock.json ./

# Copy all workspace members (npm ci requires ALL members to be present)
COPY packages/ packages/
COPY apps/ apps/

# Install all workspace dependencies
RUN --mount=type=cache,target=/root/.npm \
    npm ci

# Build the Caisse app
WORKDIR /app
RUN npm run build -w apps/mepos-caisse

# ---- Production Stage ----
FROM nginx:1.25-alpine AS production

# Copy built assets from builder
COPY --from=builder /app/apps/mepos-caisse/dist /usr/share/nginx/html

# Copy custom Nginx config
COPY apps/mepos-caisse/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD nc -z localhost 80 || exit 1

CMD ["nginx", "-g", "daemon off;"]
