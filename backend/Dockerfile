# Multi-stage Dockerfile for CampusConnect Backend
FROM node:22-alpine AS builder

WORKDIR /app

# Install build dependencies for better-sqlite3 native compilation
RUN apk add --no-cache python3 make g++ sqlite

# Copy workspace package manifests
COPY package*.json ./
COPY backend/package*.json ./backend/

# Install dependencies
RUN npm install --workspace=backend

# Copy backend source
COPY backend ./backend

# Build TypeScript to dist
RUN npm run build --workspace=backend

# Production Runner
FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5001
ENV DB_PATH=/app/data/campusconnect.db
ENV UPLOAD_DIR=/app/data/uploads

RUN apk add --no-cache sqlite curl

# Copy node_modules and built dist from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/backend/node_modules ./backend/node_modules
COPY --from=builder /app/backend/package.json ./package.json
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/src/db/schema.sql ./dist/db/schema.sql

# Persistent storage mount point for SQLite database and uploads
VOLUME ["/app/data"]

EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5001/api/health || exit 1

CMD ["node", "dist/index.js"]
