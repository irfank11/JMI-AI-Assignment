# syntax=docker/dockerfile:1

# ---------- Stage 1: build the React (Vite) frontend ----------
FROM node:18-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build
# -> produces /app/client/dist

# ---------- Stage 2: install server deps ----------
FROM node:18-alpine AS server-build
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev

# ---------- Stage 3: final runtime image ----------
FROM node:18-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Run as a non-root user (security best practice)
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=server-build /app/server/node_modules ./node_modules
COPY server/ ./
# Bundled frontend is served as static files by Express (see server/index.js)
COPY --from=client-build /app/client/dist ./public

USER appuser

EXPOSE 8080
ENV PORT=8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:${PORT}/api/health || exit 1

CMD ["node", "index.js"]
