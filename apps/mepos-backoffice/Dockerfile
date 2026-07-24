FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/ packages/
COPY apps/ apps/

RUN --mount=type=cache,target=/root/.npm \
    npm ci

RUN npm run build -w apps/mepos-backoffice

FROM nginx:1.25-alpine AS production

COPY --from=builder /app/apps/mepos-backoffice/dist /usr/share/nginx/html

COPY apps/mepos-backoffice/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD nc -z localhost 80 || exit 1

CMD ["nginx", "-g", "daemon off;"]
