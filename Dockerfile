# syntax=docker/dockerfile:1

FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    CONFIG_PATH=/app/data/config.json

COPY --from=builder /app/package.json ./
COPY --from=builder /app/package-lock.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY data/.gitignore ./data/.gitignore
RUN mkdir -p /app/data && chown -R node:node /app

USER node
EXPOSE 8080
CMD ["node", "dist/index.js"]
