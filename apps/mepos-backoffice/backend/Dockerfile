FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/ packages/
COPY apps/ apps/

RUN --mount=type=cache,target=/root/.npm \
    npm ci

RUN npm run build -w apps/mepos-backoffice/backend

FROM node:20-alpine
WORKDIR /app

COPY --from=builder /app/apps/mepos-backoffice/backend/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages

EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5001/health || exit 1

CMD ["node", "dist/index.js"]
