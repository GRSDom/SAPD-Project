# Build context is the repo root (npm workspaces): docker compose build web

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/game-core/package.json packages/game-core/
RUN npm ci
COPY tsconfig.base.json ./
COPY packages/game-core packages/game-core
COPY apps/web apps/web
RUN npm run build -w @sapd/web

FROM nginx:alpine AS runtime
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
