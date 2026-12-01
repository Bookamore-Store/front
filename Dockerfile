# syntax=docker/dockerfile:1

FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG SENTRY_RELEASE

RUN npm run build && \
    find dist -type f -name '*.map' -delete

# Common Nginx runtime configuration
FROM nginx:stable-alpine AS runtime-base

RUN apk add --no-cache jq

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY docker-entrypoint.d/40-image-bucket.sh /docker-entrypoint.d/40-image-bucket.sh
RUN chmod +x /docker-entrypoint.d/40-image-bucket.sh

COPY docker-entrypoint.d/50-sentry-config.sh /docker-entrypoint.d/50-sentry-config.sh
RUN chmod +x /docker-entrypoint.d/50-sentry-config.sh

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

# CI build: use prebuilt frontend artifacts
FROM runtime-base AS runtime-ci

COPY --from=frontend-dist / /usr/share/nginx/html/

# Local build: build frontend inside Docker
FROM runtime-base AS runtime

COPY --from=build /app/dist /usr/share/nginx/html