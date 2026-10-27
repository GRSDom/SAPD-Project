# Build context is the repo root (npm workspaces): docker compose build api

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/game-core/package.json packages/game-core/
RUN npm ci
COPY tsconfig.base.json ./
COPY packages/game-core packages/game-core
COPY apps/api apps/api
# Builds game-core first (ADR 0007), then the API
RUN npm run build -w @sapd/api

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/game-core/package.json packages/game-core/
RUN npm ci --omit=dev -w @sapd/api && npm cache clean --force
COPY --from=build /app/packages/game-core/dist packages/game-core/dist
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]
