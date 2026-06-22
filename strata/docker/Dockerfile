# Multi-stage build — everything (install, build, serve) happens in the container.
# The host needs only Docker.

# ---- builder: install deps and build the Vite app ----
FROM node:20-slim AS builder
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

# ---- runtime: serve dist/ + the /api file store from one Express process ----
FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8000

# Carry over the installed deps and built assets. tsx (in node_modules) runs the
# TypeScript server directly; no separate server build step.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/src ./src
COPY --from=builder /app/package.json ./package.json

# Run as the unprivileged built-in `node` user (uid 1000) rather than root.
# It matches the host owner of the bind-mounted data/, so goals.json isn't root-owned.
USER node

EXPOSE 8000
CMD ["npm", "run", "start"]
